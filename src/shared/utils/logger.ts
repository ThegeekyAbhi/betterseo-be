import { logger } from '@sentry/node';

export default class Logger {
  public static info(message: string | Record<string, any>): void {
    console.log(message);
    const payload =
      typeof message === 'string' ? message : JSON.stringify(message);
    logger.info(payload);
  }

  public static warn(message: string | Record<string, any>): void {
    console.warn(message);
    const payload =
      typeof message === 'string' ? message : JSON.stringify(message);
    logger.warn(payload);
  }

  public static debug(message: string | Record<string, any>): void {
    console.debug(message);
    const payload =
      typeof message === 'string' ? message : JSON.stringify(message);
    logger.debug(payload);
  }

  public static error(message: string | Record<string, any>): void {
    console.error(message);
    const payload =
      typeof message === 'string' ? message : JSON.stringify(message);
    logger.error(payload);
  }
}
