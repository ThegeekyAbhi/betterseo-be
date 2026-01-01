import * as Sentry from '@sentry/node';
import express, { Express } from 'express';
import { connectDb } from './shared/config/db';
import cors from 'cors';
import helmet from 'helmet';
import './workers/index';
import 'dotenv/config';
import router from './apis/routes';
import { startBullBoardServer } from './shared/queues/bull-board';
import { PromptRun } from './shared/model/promptRun';
const app = express();
const startServer = async () => {
  try {
    const res = await PromptRun.findAll();
    await connectDb();
    startBullBoardServer();
    Sentry.setupExpressErrorHandler(app);
    app.use(cors());
    app.use(express.urlencoded({ limit: '50mb', extended: false }));
    app.use(express.json({ limit: '50mb' }));
    app.use(helmet());
    app.use('/api/v1', router);

    app.listen(3000, () => {
      console.log('Server running on http://localhost:3000');
    });
  } catch (error: any) {
    console.log('Got error ');
    console.error(error?.message || '');
  }
};

startServer();
