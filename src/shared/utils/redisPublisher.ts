import {  redisPubSub } from '../config/redis';
import logger from './logger';

export enum AnalysisEventType {
  CONNECTED = 'connected',
  STARTED = 'started',
  PROMPTS_GENERATED = 'prompts_generated',
  PROMPT_RUNNING = 'prompt_running',
  PROMPT_COMPLETED = 'prompt_completed',
  PROMPT_FAILED = 'prompt_failed',
  ANALYZING_BRANDS = 'analyzing_brands',
  PROGRESS_UPDATE = 'progress_update',
  COMPLETED = 'completed',
  FAILED = 'failed',
}

export interface SSEEvent {
  type: AnalysisEventType;
  lookupId: string;
  timestamp: string;
  data?: any;
}

export async function publishAnalysisEvent(
  lookupId: string,
  type: AnalysisEventType,
  data?: any
): Promise<void> {
  const event: SSEEvent = {
    type,
    lookupId,
    timestamp: new Date().toISOString(),
    data,
  };

  const channel = `analysis:${lookupId}`;

  try {
    await redisPubSub.publish(channel, JSON.stringify(event));

    logger.info({
      message: 'SSE event published',
      channel,
      type,
    });
  } catch (error: any) {
    logger.error({
      message: 'Failed to publish SSE event',
      channel,
      type,
      error: error.message,
    });
  }
}
