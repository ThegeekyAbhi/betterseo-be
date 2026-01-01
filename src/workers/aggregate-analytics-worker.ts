import { Worker, Job } from 'bullmq';
import { redis } from '../shared/config/redis';
import logger from '../shared/utils/logger';
import {
  aggregateAnalyticsQueue,
  IAggregateResultsJobData,
} from '../shared/queues/aggregate-analytics-queue';
import { PromptRun, PromptRunStatus } from '../shared/model/promptRun';
import { Lookup, LookupStatus } from '../shared/model/lookup';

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
      }
    > = {};

    for (const brand of brandNames) {
      brandStats[brand] = {
        mentionCount: 0,
        appearedInPrompts: 0,
        contexts: [],
        promptsMentioned: [],
        promptsNotMentioned: [],
      };
    }

    for (const run of promptRuns) {
      const mentions = run.brandResults?.mentions || [];
      const mentionedBrands = new Set(mentions.map(m => m.brandName));

      for (const mention of mentions) {
        const brand = mention.brandName;

        if (!brandStats[brand]) {
          brandStats[brand] = {
            mentionCount: 0,
            appearedInPrompts: 0,
            contexts: [],
            promptsMentioned: [],
            promptsNotMentioned: [],
          };
        }

        brandStats[brand].mentionCount += mention.mentionCount;
        brandStats[brand].appearedInPrompts += 1;
        brandStats[brand].contexts.push(...mention.context);
        brandStats[brand].promptsMentioned.push({
          promptId: run.id,
          prompt: run.prompt,
          context: mention.context.join(' '),
        });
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

    const totalPrompts = promptRuns.length;
    const totalMentions = Object.values(brandStats).reduce(
      (sum, b) => sum + b.mentionCount,
      0
    );

    const results = {
      totalPrompts,
      totalMentions,
      brands: Object.entries(brandStats)
        .map(([brandName, stats]) => ({
          brandName,
          mentionCount: stats.mentionCount,
          aiVisibility:
            ((stats.appearedInPrompts / totalPrompts) * 100).toFixed(1) + '%', // "60%"
          citationShare:
            totalMentions > 0
              ? ((stats.mentionCount / totalMentions) * 100).toFixed(1) + '%'
              : '0%',
          appearedIn: `${stats.appearedInPrompts}/${totalPrompts}`, // "6/10"
          contexts: stats.contexts.slice(0, 3), // Top 3 contexts
          promptsMentioned: stats.promptsMentioned,
          promptsNotMentioned: stats.promptsNotMentioned,
        }))
        .sort((a, b) => b.mentionCount - a.mentionCount), // Sort by mentions (leaderboard)
    };

    await Lookup.update(
      { results, status: LookupStatus.COMPLETED },
      { where: { id: lookupId } }
    );

    logger.info({
      message: 'Aggregation complete',
      lookupId,
      brandsFound: results.brands.length,
    });

    return { success: true, results };
  },
  { connection: redis, concurrency: 1 }
);

aggregateResultsWorker.on('completed', job => {
  logger.info({ message: 'Aggregation job completed', jobId: job.id });
});

aggregateResultsWorker.on('failed', (job, err) => {
  logger.error({
    message: 'Aggregation job failed',
    jobId: job?.id,
    error: err.message,
  });
});

aggregateResultsWorker.on('completed', job => {
  logger.info({
    message: 'Aggregation job completed',
    jobId: job.id,
    lookupId: job.data.lookupId,
  });
});

aggregateResultsWorker.on('failed', (job, err) => {
  logger.error({
    message: 'Aggregation job failed',
    jobId: job?.id,
    lookupId: job?.data?.lookupId,
    error: err.message,
    stack: err.stack,
  });
});
