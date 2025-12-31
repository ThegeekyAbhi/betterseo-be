import { Router } from 'express';
import * as analyticsController from '../controllers/analytics-controller';
import { verifyAccessToken } from '../middleware/auth';
const router = Router();

router.get('/', verifyAccessToken(), analyticsController.getUserAnalytics);
router.post('/', verifyAccessToken(), analyticsController.startAnalysis);

export default router;
