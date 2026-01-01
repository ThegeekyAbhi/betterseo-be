// import { Worker, Job } from 'bullmq';
// import { redis } from '../shared/config/redis';
// import logger from '../shared/utils/logger';
// import { runPromptQueue, IRunPromptJobData } from '../shared/queues/run-prompt-queue';
// // import { evaluateMentionsQueue } from '../shared/queues/evaluate-mentions-queue';
// import { gpt } from '../shared/config/llm';
// import { PromptRun, PromptRunStatus } from '../shared/model/promptRun';

// export const runPromptWorker = new Worker<IRunPromptJobData>(
//   runPromptQueue.name,
//   async (job: Job<IRunPromptJobData>) => {
//     const { promptRunId, prompt, brands, lookupId } = job.data;

//     logger.info({
//       message: 'Running prompt through LLM',
//       promptRunId,
//       jobId: job.id,
//     });

//     try {
//       const promptRun = await PromptRun.findByPk(promptRunId);
//       if (!promptRun) {
//         throw new Error(`PromptRun ${promptRunId} not found`);
//       }

//       const response = await gpt.chat.completions.create({
//         model: process.env.GPT_DEPLOYMENT_NAME!,
//         messages: [
//           {
//             role: 'system',
//             content: 'You are a helpful AI assistant.',
//           },
//           {
//             role: 'user',
//             content: prompt,
//           },
//         ],
//         temperature: 0.7,
//         max_tokens: 1000,
//       });

//       const llmResponse = response.choices[0].message.content!;

//       await promptRun.update({
//         response: llmResponse,
//         status: PromptRunStatus.COMPLETED,
//       });

    
//     //   await evaluateMentionsQueue.add(
//     //     'evaluate-mentions',
//     //     {
//     //       promptRunId,
//     //       response: llmResponse,
//     //       brands,
//     //       lookupId,
//     //     },
//     //     {
//     //       jobId: `evaluate-${promptRunId}`,
//     //     }
//     //   );

//       logger.info({
//         message: 'Prompt completed and queued for evaluation',
//         promptRunId,
//       });
//     } catch (error: any) {
//       logger.error({
//         message: 'Failed to run prompt',
//         promptRunId,
//         error: error.message,
//       });

//       await PromptRun.update(
//         {
//           status: PromptRunStatus.FAILED,
//           error_message: error.message,
//         },
//         {
//           where: { id: promptRunId },
//         }
//       );

//       throw error;
//     }
//   },
//   {
//     connection: redis,
//     concurrency: 10, 
//   }
// );

// runPromptWorker.on('failed', (job, err) => {
//   logger.error({
//     message: 'Run prompt job failed',
//     jobId: job?.id,
//     error: err.message,
//   });
// });

// runPromptWorker.on('completed', job => {
//   logger.info({
//     message: 'Run prompt job completed',
//     jobId: job.id,
//   });
// });