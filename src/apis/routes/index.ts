import { Router } from 'express';
import userRouter from './user-routes';
import analyticsRouter from './analytics-routes';
const router = Router();

router.use('/user', userRouter);
router.use('/analytics', analyticsRouter);

export default router;
