import * as Sentry from '@sentry/node';
import express, { Express } from 'express';
import { connectDb } from './shared/config/db';
import cors from 'cors';
import helmet from 'helmet';
const app = express();
import 'dotenv/config';
import router from './apis/routes';

const startServer = async () => {
  await connectDb();
  Sentry.setupExpressErrorHandler(app);
  app.use(cors());
  app.use(express.urlencoded({ limit: '50mb', extended: false }));
  app.use(express.json({ limit: '50mb' }));
  app.use(helmet());
  app.use('/api/v1', router);

  app.get('/debug-sentry', function mainHandler(req, res) {
    throw new Error('My first Sentry error!');
  });

  app.listen(3000, () => {
    console.log('Server running on http://localhost:3000');
  });
};

startServer();
