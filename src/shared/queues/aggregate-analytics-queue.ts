import { Queue } from 'bullmq';
import { redis } from '../config/redis';
import { addQueueToBullBoard } from './bull-board';

export interface IAggregateResultsJobData {
  lookupId: string;
  brandNames: string[];
}

export const aggregateAnalyticsQueue = new Queue<IAggregateResultsJobData>(
  'aggregate-results',
  {
    connection: redis,
    defaultJobOptions: {
      removeOnComplete: 100,
      removeOnFail: 500,
      attempts: 2,
      backoff: {
        type: 'exponential',
        delay: 5000,
      },
    },
  }
);

addQueueToBullBoard(aggregateAnalyticsQueue, { name: 'Aggregate Results Queue' });
