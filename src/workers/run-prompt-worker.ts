import { Worker, Job } from 'bullmq';
import { redis } from '../shared/config/redis';
import logger from '../shared/utils/logger';
import {
  runPromptQueue,
  IRunPromptJobData,
} from '../shared/queues/run-prompt-queue';
import { gpt, groq3Mini, llama } from '../shared/config/llm';
import { PromptRun, PromptRunStatus } from '../shared/model/promptRun';

export const runPromptWorker = new Worker<IRunPromptJobData>(
  runPromptQueue.name,
  async (job: Job<IRunPromptJobData>) => {
    const { prompt, lookupId, model = 'gpt' } = job.data;

    logger.info({
      message: 'Running prompt through LLM',
      jobId: job.id,
      model,
      lookupId,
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

        case 'groq':
          response = await groq3Mini.chat.completions.create({
            model: 'llama-3.3-70b-versatile',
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

      const promptRun = await PromptRun.create({
        response: llmResponse,
        status: PromptRunStatus.COMPLETED,
        prompt,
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
