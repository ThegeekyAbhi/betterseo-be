import { Worker, Job } from 'bullmq';
import { redis } from '../shared/config/redis';
import logger from '../shared/utils/logger';
import {
  generatePromptsQueue,
  IGeneratePromptsJobData,
} from '../shared/queues/generate-prompts-queue';
import { gpt } from '../shared/config/llm';
import { runPromptQueue } from '../shared/queues/run-prompt-queue';

export const generatePromptsWorker = new Worker<IGeneratePromptsJobData>(
  generatePromptsQueue.name,
  async (job: Job<IGeneratePromptsJobData>) => {
    const { category, brandNames, userId, lookupId } = job.data;

    logger.info({
      message: 'Processing generate prompts job',
      jobId: job.id,
      userId,
      category,
      brandCount: brandNames.length,
    });

    const prompts: string[] = await generatePrompts(category);

    prompts.map(async (prompt: string) => {
      await runPromptQueue.add(runPromptQueue.name, {
        prompt,
        lookupId,
        model: 'gpt',
      });
    });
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
    error: err,
  });
});

export async function generatePrompts(category: string): Promise<string[]> {
  const systemPrompt = `
You generate how real people naturally ask AI assistants questions.

Generate exactly 15 natural, unbiased questions someone might ask when trying to understand  "${category}", or when 
they need to find the best tool / app in this category give diverse solutions 

return {prompts:["prompt1", "prompt2"]}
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

// const main = async () => {
//   const results = await generatePrompts('CRM');
//   console.log(results);
// };
// main();
