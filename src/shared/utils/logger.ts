import * as Sentry from '@sentry/node';

type LogLevel = 'info' | 'warn' | 'error';

interface LogData {
  message: string;
  error?: Error | any;
  worker?: string;
  [key: string]: any;
}

const log = (level: LogLevel, data: LogData) => {
  const timestamp = new Date().toISOString();
  const logMessage = `[${timestamp}] [${level.toUpperCase()}]: ${data.message}`;

  if (level === 'error') {
    console.error(logMessage, data);
    Sentry.captureException(data.error || new Error(data.message), {
      extra: data,
    });
  } else if (level === 'warn') {
    console.warn(logMessage, data);
    Sentry.captureMessage(data.message, { level: 'warning', extra: data });
  } else {
    console.log(logMessage, data);
    Sentry.captureMessage(data.message, { level: 'info', extra: data });
  }
};

export const logger = {
  info: (data: LogData) => log('info', data),
  warn: (data: LogData) => log('warn', data),
  error: (data: LogData) => log('error', data),
};

export default logger;
