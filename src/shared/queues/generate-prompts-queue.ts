import { Queue } from 'bullmq';
import { redis } from '../config/redis';
import { addQueueToBullBoard } from './bull-board';

export interface IGeneratePromptsJobData {
  category: string;
  brandNames: string[];
  model:string;
  userId: string;
  lookupId:string;
}
export const generatePromptsQueue = new Queue<IGeneratePromptsJobData>(
  'generate-prompts',
  {
    connection: redis,
    defaultJobOptions: {
      removeOnComplete: 100,
      removeOnFail: 500,
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 2000,
      },
    },
  }
);

addQueueToBullBoard(generatePromptsQueue, { name: 'Generate Prompts Queue' });
