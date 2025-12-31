import Redis from 'ioredis';
import logger from '../utils/logger';
import 'dotenv/config';
const { REDIS_HOST, REDIS_PORT, REDIS_PASSWORD } = process.env;

if (!REDIS_HOST || !REDIS_PORT || !REDIS_PASSWORD) {
  throw new Error('Please gib Redis creds in .env');
}
export const redis = new Redis({
  host: REDIS_HOST,
  port: Number(REDIS_PORT),
  password: REDIS_PASSWORD,
  maxRetriesPerRequest: null,
  retryStrategy: times => {
    const delay = Math.min(times * 50, 2000);
    logger.warn('Redis Error ');
    return delay;
  },
});

redis.on('connect', () => {
  logger.info('connected to redis');
});

redis.on('ready', () => {
  logger.info('Redis is ready');
});

redis.on('error', err => {
  logger.error({
    message: 'Redis connection error',
    error: err,
    host: REDIS_HOST,
    port: REDIS_PORT,
  });
});

redis.on('close', () => {
  logger.warn('redis connection closed');
});

redis.on('reconnecting', () => {
  logger.warn({
    message: 'Reconnecting to Redis',
    host: REDIS_HOST,
    port: REDIS_PORT,
  });
});

export default redis;
