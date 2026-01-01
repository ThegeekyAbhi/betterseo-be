import { Router } from 'express';
import * as analyticsController from '../controllers/analytics-controller';
import { verifyAccessToken } from '../middleware/auth';
import { validateStartAnalysis } from '../validator/analytics-validator';
const router = Router();

router.get('/', verifyAccessToken(), analyticsController.getUserAnalytics);
router.post('/', validateStartAnalysis , verifyAccessToken(), analyticsController.startAnalysis);

export default router;
