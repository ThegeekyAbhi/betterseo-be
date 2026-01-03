import { Worker, Job } from 'bullmq';
import { redis } from '../shared/config/redis';
import logger from '../shared/utils/logger';
import {
  runPromptQueue,
  IRunPromptJobData,
} from '../shared/queues/run-prompt-queue';
import { gpt, groq3Mini, llama } from '../shared/config/llm';
import {
  PromptAnalysisResult,
  PromptRun,
  PromptRunStatus,
} from '../shared/model/promptRun';
import { aggregateAnalyticsQueue } from '../shared/queues/aggregate-analytics-queue';
import {
  AnalysisEventType,
  publishAnalysisEvent,
} from '../shared/utils/redisPublisher';

async function analyzeResponse(
  response: string,
  originalPrompt: string
): Promise<PromptAnalysisResult> {
  const analysisPrompt = `
You are analyzing an AI assistant's response to extract brand mentions.

Original Question: "${originalPrompt}"

AI Response:
"""
${response}
"""

Extract:
1. Which brands were mentioned (exact matches or close variants)
2. How many times each was mentioned
3. The context/sentence where each was mentioned
5. Position/rank (1st brand mentioned = position 1, etc.)
6. Any URLs/pages cited near the brand mention
7. Whether the brand was explicitly recommended

Return JSON:
{
  "mentions": [
    {
      "brandName": "HubSpot",
      "mentionCount": 2,
      "context": ["HubSpot offers a free tier...", "...HubSpot's CRM is easy to use..."],
      "sentiment": "positive",
      "position": 1,
      "isRecommended": true,
      "citedPages": [{"page": "lemlist page", "context": "..."}]
    }
  ],
}
`;

  const analysisResponse = await gpt.chat.completions.create({
    model: process.env.GPT_DEPLOYMENT_NAME!,
    messages: [{ role: 'user', content: analysisPrompt }],
    temperature: 0.1,
    response_format: { type: 'json_object' },
  });

  return JSON.parse(analysisResponse.choices[0].message.content!);
}

export const runPromptWorker = new Worker<IRunPromptJobData>(
  runPromptQueue.name,
  async (job: Job<IRunPromptJobData>) => {
    const { prompt, lookupId, model = 'gpt', brandNames } = job.data;

    logger.info({
      message: 'Running prompt through LLM',
      jobId: job.id,
      model,
      lookupId,
    });

    await publishAnalysisEvent(lookupId, AnalysisEventType.PROMPT_RUNNING, {
      message: `Getting result for ${prompt}`,
    });

    try {
      let response;

      switch (model) {
        case 'gpt':
          response = await gpt.chat.completions.create({
            model: process.env.GPT_DEPLOYMENT_NAME!,
            messages: [{ role: 'user', content: prompt }],
            temperature: 0.7,
            max_tokens: 1000,
          });
          break;

        case 'grok':
          response = await groq3Mini.chat.completions.create({
            model: process.env.GROQ_MODEL_NAME!,
            messages: [{ role: 'user', content: prompt }],
            temperature: 0.7,
            max_tokens: 1000,
          });
          break;

        case 'llama':
          response = await llama.chat.completions.create({
            model: process.env.LLAMA_MODEL_NAME!,
            messages: [{ role: 'user', content: prompt }],
            temperature: 0.7,
            max_tokens: 1000,
          });
          break;

        default:
          throw new Error(`Unsupported model: ${model}`);
      }

      const llmResponse = response.choices[0].message.content!;

      await publishAnalysisEvent(lookupId, AnalysisEventType.PROMPT_COMPLETED, {
        prompt,
        result: llmResponse,
      });

      const analyticsResult = await analyzeResponse(llmResponse, prompt);

      await publishAnalysisEvent(lookupId, AnalysisEventType.ANALYZING_BRANDS, {
        message: 'Analyzing Resposne Completed',
        result: analyticsResult,
      });

      const promptRun = await PromptRun.create({
        response: llmResponse,
        status: PromptRunStatus.COMPLETED,
        prompt,
        model,
        brandResults: analyticsResult,
        lookup_id: lookupId,
      });

      logger.info({
        message: 'Prompt executed successfully',
        jobId: job.id,
        promptId: promptRun.id,
        responseLength: llmResponse.length,
      });

      return { success: true, response: llmResponse };
    } catch (error: any) {
      logger.error({
        message: 'Failed to run prompt',
        jobId: job.id,
        error: error.message,
        stack: error.stack,
      });

      throw error;
    }
  },
  {
    connection: redis,
    concurrency: 10,
  }
);

runPromptWorker.on('failed', (job, err) => {
  logger.error({
    message: 'Run prompt job failed',
    jobId: job?.id,
    error: err.message,
  });
});

runPromptWorker.on('completed', job => {
  logger.info({
    message: 'Run prompt job completed',
    jobId: job.id,
  });
});
