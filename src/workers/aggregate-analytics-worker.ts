import { Worker, Job } from 'bullmq';
import { redis } from '../shared/config/redis';
import logger from '../shared/utils/logger';
import {
  aggregateAnalyticsQueue,
  IAggregateResultsJobData,
} from '../shared/queues/aggregate-analytics-queue';
import { PromptRun, PromptRunStatus } from '../shared/model/promptRun';
import { Lookup, LookupStatus } from '../shared/model/lookup';
import {
  AnalysisEventType,
  publishAnalysisEvent,
} from '../shared/utils/redisPublisher';

export const aggregateResultsWorker = new Worker<IAggregateResultsJobData>(
  aggregateAnalyticsQueue.name,
  async (job: Job<IAggregateResultsJobData>) => {
    const { lookupId, brandNames } = job.data;

    logger.info({
      message: 'Starting aggregation',
      lookupId,
      trackingBrands: brandNames,
    });

    const promptRuns = await PromptRun.findAll({
      where: { lookup_id: lookupId, status: PromptRunStatus.COMPLETED },
      attributes: ['id', 'prompt', 'brandResults'],
    });

    if (promptRuns.length === 0) {
      throw new Error(`No completed prompts found for lookup ${lookupId}`);
    }

    const brandStats: Record<
      string,
      {
        mentionCount: number;
        appearedInPrompts: number;
        contexts: string[];
        promptsMentioned: Array<{
          promptId: string;
          prompt: string;
          context: string;
        }>;
        promptsNotMentioned: Array<{ promptId: string; prompt: string }>;
        isTracked: boolean; // User's brand vs discovered
      }
    > = {};

    const normalizedTrackingBrands = brandNames.map(b =>
      b.toLowerCase().trim()
    );

    for (const brand of brandNames) {
      brandStats[brand] = {
        mentionCount: 0,
        appearedInPrompts: 0,
        contexts: [],
        promptsMentioned: [],
        promptsNotMentioned: [],
        isTracked: true,
      };
    }

    const discoveredBrands: Record<string, number> = {};

    // Process each prompt
    for (const run of promptRuns) {
      const mentions = run.brandResults?.mentions || [];
      const mentionedBrands = new Set<string>();

      for (const mention of mentions) {
        const normalizedBrand = mention.brandName.toLowerCase().trim();

        const matchedTrackedBrand = brandNames.find(
          tb =>
            normalizedBrand.includes(tb.toLowerCase()) ||
            tb.toLowerCase().includes(normalizedBrand)
        );

        if (matchedTrackedBrand) {
          mentionedBrands.add(matchedTrackedBrand);

          if (!brandStats[matchedTrackedBrand]) {
            brandStats[matchedTrackedBrand] = {
              mentionCount: 0,
              appearedInPrompts: 0,
              contexts: [],
              promptsMentioned: [],
              promptsNotMentioned: [],
              isTracked: true,
            };
          }

          brandStats[matchedTrackedBrand].mentionCount += mention.mentionCount;
          brandStats[matchedTrackedBrand].appearedInPrompts += 1;
          brandStats[matchedTrackedBrand].contexts.push(
            ...mention.context.slice(0, 1)
          ); // Only 1 context per prompt
          brandStats[matchedTrackedBrand].promptsMentioned.push({
            promptId: run.id,
            prompt: run.prompt,
            context: mention.context[0] || '',
          });
        } else {
          discoveredBrands[mention.brandName] =
            (discoveredBrands[mention.brandName] || 0) + mention.mentionCount;
        }
      }

      for (const brand of brandNames) {
        if (!mentionedBrands.has(brand)) {
          brandStats[brand].promptsNotMentioned.push({
            promptId: run.id,
            prompt: run.prompt,
          });
        }
      }
    }

    const top5Discovered = Object.entries(discoveredBrands)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
      .map(([name]) => name);

    for (const brandName of top5Discovered) {
      if (!brandStats[brandName]) {
        brandStats[brandName] = {
          mentionCount: 0,
          appearedInPrompts: 0,
          contexts: [],
          promptsMentioned: [],
          promptsNotMentioned: [], // Empty for discovered brands
          isTracked: false,
        };

        for (const run of promptRuns) {
          const mention = run.brandResults?.mentions?.find(
            m => m.brandName === brandName
          );
          if (mention) {
            brandStats[brandName].mentionCount += mention.mentionCount;
            brandStats[brandName].appearedInPrompts += 1;
            brandStats[brandName].contexts.push(mention.context[0] || '');
            brandStats[brandName].promptsMentioned.push({
              promptId: run.id,
              prompt: run.prompt,
              context: mention.context[0] || '',
            });
          }
        }
      }
    }

    const totalPrompts = promptRuns.length;
    const totalMentions = Object.values(brandStats).reduce(
      (sum, b) => sum + b.mentionCount,
      0
    );

    const results = {
      totalPrompts,
      totalMentions,
      trackedBrands: Object.entries(brandStats)
        .filter(([, stats]) => stats.isTracked)
        .map(([brandName, stats]) => ({
          brandName,
          mentionCount: stats.mentionCount,
          aiVisibility: `${(
            (stats.appearedInPrompts / totalPrompts) *
            100
          ).toFixed(1)}%`,
          citationShare:
            totalMentions > 0
              ? `${((stats.mentionCount / totalMentions) * 100).toFixed(1)}%`
              : '0%',
          appearedIn: `${stats.appearedInPrompts}/${totalPrompts}`,
          contexts: stats.contexts.slice(0, 3),
          promptsMentioned: stats.promptsMentioned,
          promptsNotMentioned: stats.promptsNotMentioned,
        }))
        .sort((a, b) => b.mentionCount - a.mentionCount),

      topCompetitors: Object.entries(brandStats)
        .filter(([, stats]) => !stats.isTracked)
        .map(([brandName, stats]) => ({
          brandName,
          mentionCount: stats.mentionCount,
          aiVisibility: `${(
            (stats.appearedInPrompts / totalPrompts) *
            100
          ).toFixed(1)}%`,
          citationShare:
            totalMentions > 0
              ? `${((stats.mentionCount / totalMentions) * 100).toFixed(1)}%`
              : '0%',
          appearedIn: `${stats.appearedInPrompts}/${totalPrompts}`,
          contexts: stats.contexts.slice(0, 2), // Just 2 contexts for competitors
        }))
        .sort((a, b) => b.mentionCount - a.mentionCount),
    };

    await Lookup.update(
      { results, status: LookupStatus.COMPLETED },
      { where: { id: lookupId } }
    );

    await publishAnalysisEvent(lookupId, AnalysisEventType.COMPLETED, {
      message: 'Analysis Completed Successfully',
    });

    logger.info({
      message: 'Aggregation complete',
      lookupId,
      trackedBrands: results.trackedBrands.length,
      competitors: results.topCompetitors.length,
    });

    return { success: true, results };
  },
  { connection: redis, concurrency: 1 }
);

aggregateResultsWorker.on('failed', (job, err) => {
  logger.error({
    message: 'Aggregate results job failed',
    jobId: job?.id,
    error: err.message,
  });
});

aggregateResultsWorker.on('completed', job => {
  logger.info({
    message: 'Aggregate results job completed',
    jobId: job.id,
  });
});
