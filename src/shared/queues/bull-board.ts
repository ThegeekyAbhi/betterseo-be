import express from 'express';
import { createBullBoard } from '@bull-board/api';
import { BullMQAdapter } from '@bull-board/api/bullMQAdapter';
import { ExpressAdapter } from '@bull-board/express';
import { Queue } from 'bullmq';
import logger from '../utils/logger';

const {
  BULL_BOARD_USERNAME,
  BULL_BOARD_PASSWORD,
  BULL_BOARD_PORT = '4000',
} = process.env;

if (!BULL_BOARD_PASSWORD || !BULL_BOARD_USERNAME) {
  throw new Error('Add BullBoard stuffs buddy');
}

const serverAdapter = new ExpressAdapter();
serverAdapter.setBasePath('/');

const { addQueue } = createBullBoard({
  queues: [],
  serverAdapter,
  options: {
    uiConfig: {
      boardTitle: 'Better SEO ',
    },
  },
});

const app = express();

app.use((req, res, next) => {
  const auth = req.headers.authorization;

  if (!auth?.startsWith('Basic ')) {
    res.setHeader('WWW-Authenticate', 'Basic realm="Bull Board"');
    return res.status(401).send('Authentication required');
  }

  const [u, p] = Buffer.from(auth.split(' ')[1], 'base64')
    .toString()
    .split(':');

  if (u === BULL_BOARD_USERNAME && p === BULL_BOARD_PASSWORD) {
    logger.info({
      message: 'Bull Board accessed',
      username: u,
    });
    return next();
  }

  logger.warn({
    message: 'Bull Board auth failed',
    username: u,
  });

  res.setHeader('WWW-Authenticate', 'Basic realm="Bull Board"');
  return res.status(401).send('Invalid credentials');
});

app.use('/', serverAdapter.getRouter());

export const addQueueToBullBoard = (
  queue: Queue,
  options?: { name?: string }
) => {
  const queueName = options?.name || queue.name;
  addQueue(new BullMQAdapter(queue));

  logger.info({
    message: 'Queue added to Bull Board',
    queue: queueName,
  });
};

export const startBullBoardServer = () => {
  const port = Number(BULL_BOARD_PORT);

  app.listen(port, () => {
    logger.info({
      message: 'Bull Board server started',
      port,
    });
  });
};
