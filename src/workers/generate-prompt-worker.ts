import { Worker, Job, FlowProducer } from 'bullmq';
import { redis } from '../shared/config/redis';
import logger from '../shared/utils/logger';
import {
  generatePromptsQueue,
  IGeneratePromptsJobData,
} from '../shared/queues/generate-prompts-queue';
import { gpt } from '../shared/config/llm';
import { runPromptQueue } from '../shared/queues/run-prompt-queue';
import { aggregateAnalyticsQueue } from '../shared/queues/aggregate-analytics-queue';
import {
  AnalysisEventType,
  publishAnalysisEvent,
} from '../shared/utils/redisPublisher';

const flowProducer = new FlowProducer({ connection: redis });

export const generatePromptsWorker = new Worker<IGeneratePromptsJobData>(
  generatePromptsQueue.name,
  async (job: Job<IGeneratePromptsJobData>) => {
    const { category, brandNames, userId, lookupId , model } = job.data;

    logger.info({
      message: 'Processing generate prompts job',
      jobId: job.id,
      userId,
      category,
      brandCount: brandNames.length,
    });

    await publishAnalysisEvent(lookupId, AnalysisEventType.STARTED, {
      message: `Generating prompts for "${category}"`,
      category,
      brands: brandNames,
    });

    const prompts: string[] = await generatePrompts(category);

    await publishAnalysisEvent(lookupId, AnalysisEventType.PROMPTS_GENERATED, {
      message: `Generated ${prompts.length} prompts`,
      totalPrompts: prompts.length,
      samplePrompts: prompts.slice(0, 5),
    });

    const flow = await flowProducer.add({
      name: 'aggregate-results',
      queueName: aggregateAnalyticsQueue.name,
      data: {
        lookupId,
        brandNames,
      },
      children: prompts.map((prompt) => ({
        name: runPromptQueue.name,
        queueName: runPromptQueue.name,
        data: {
          prompt,
          lookupId,
          model,
        },
      })),
    });

    logger.info({
      message:
        'Flow created - aggregation will auto-trigger when all prompts complete',
      jobId: job.id,
      lookupId,
      totalPrompts: prompts.length,
      flowJobId: flow.job.id,
    });

    return {
      success: true,
      totalPrompts: prompts.length,
      flowJobId: flow.job.id,
    };
  },
  {
    connection: redis,
    concurrency: 3,
  }
);

generatePromptsWorker.on('failed', (job, err) => {
  logger.error({
    message: 'Generate prompts job failed',
    jobId: job?.id,
    error: err.message,
  });
});

generatePromptsWorker.on('completed', job => {
  logger.info({
    message: 'Generate prompts job completed',
    jobId: job.id,
  });
});

export async function generatePrompts(category: string): Promise<string[]> {
  const systemPrompt = `
Generate 15 realistic questions people ask when researching ${category} solutions.

Mix these question types:
1. Direct recommendations: "Best ${category} tools?"
2. Use case specific: "${category} for [startups/enterprise/freelancers]?"
3. Comparison: "X vs Y in ${category}"
4. Budget: "Affordable/free ${category} options?"
5. Alternatives: "Tools similar to [popular brand]?"
6. Feature-based: "${category} with [specific feature]?"

Basically types of questions people ask search for the ${category} !
Return JSON: {"prompts":["q1", "q2", ...]}
`;

  const userPrompt = `Generate exactly 15 natural questions a user might ask an AI assistant when considering or exploring "${category}". Respond only with valid JSON and nothing else in the form: {"prompts":["question1","question2", ...]}`;

  const response = await gpt.chat.completions.create({
    model: process.env.GPT_DEPLOYMENT_NAME!,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
    temperature: 0.8,
    response_format: { type: 'json_object' },
  });

  const result = JSON.parse(response.choices[0].message.content!);
  return result.prompts;
}
