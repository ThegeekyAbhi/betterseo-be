import * as Sentry from '@sentry/node';
import express, { Express } from 'express';
import { connectDb } from './shared/config/db';
import cors from 'cors';
import helmet from 'helmet';
const app = express();
import 'dotenv/config';
import router from './apis/routes';
import redis from './shared/config/redis';

const startServer = async () => {
  try {
    await connectDb();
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
