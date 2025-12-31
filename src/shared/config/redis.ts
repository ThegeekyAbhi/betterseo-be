import Redis from 'ioredis';
import logger from '../utils/logger';

const { REDIS_HOST, REDIS_PORT, REDIS_PASSWORD } = process.env;

export const redis = new Redis({
  host: REDIS_HOST ,
  port: Number(REDIS_PORT),
  password: REDIS_PASSWORD,
  retryStrategy: (times) => {
    const delay = Math.min(times * 50, 2000);
    logger.warn({
      message: 'Retrying Redis connection',
      attempt: times,
      delay: `${delay}ms`,
    });
    return delay;
  },
});

redis.on('connect', () => {
  logger.info({
    message: 'Connected to Redis',
    host: REDIS_HOST,
    port: REDIS_PORT,
  });
});

redis.on('ready', () => {
  logger.info({
    message: 'Redis is ready',
  });
});

redis.on('error', (err) => {
  logger.error({
    message: 'Redis connection error',
    error: err,
    host: REDIS_HOST,
    port: REDIS_PORT,
  });
});

redis.on('close', () => {
  logger.warn({
    message: 'Redis connection closed',
  });
});

redis.on('reconnecting', () => {
  logger.warn({
    message: 'Reconnecting to Redis',
    host: REDIS_HOST,
    port: REDIS_PORT,
  });
});

export default redis;
