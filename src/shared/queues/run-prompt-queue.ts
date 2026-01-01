import { Queue } from 'bullmq';
import { redis } from '../config/redis';
import { addQueueToBullBoard } from './bull-board';

export interface IRunPromptJobData {
  prompt: string;
  lookupId: string;
  model?: string;
  brandNames: string[];
}

export const runPromptQueue = new Queue<IRunPromptJobData>('run-prompt', {
  connection: redis,
  defaultJobOptions: {
    removeOnComplete: 100,
    removeOnFail: 500,
    attempts: 2,
    backoff: {
      type: 'exponential',
      delay: 3000,
    },
  },
});

addQueueToBullBoard(runPromptQueue, { name: 'Run Prompt Queue' });
