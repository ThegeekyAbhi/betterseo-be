import { Router } from 'express';
import * as analyticsController from '../controllers/analytics-controller';
import { verifyAccessToken } from '../middleware/auth';
import * as analyticsValidator from '../validator/analytics-validator';
const router = Router();

router.get(
  '/',
  verifyAccessToken(),
  analyticsValidator.validateGetHistory,
  analyticsController.getUserAnalytics
);

router.get(
  '/lookup/:lookupId',
  verifyAccessToken(),
  analyticsValidator.validateGetLookup,
  analyticsController.getLookup
);

router.get(
  '/prompts-used',
  verifyAccessToken(),
  analyticsValidator.validatePromptsUsed,
  analyticsController.getPromptsByLookupId
);
router.get(
  '/prompt/:promptId',
  verifyAccessToken(),
  analyticsValidator.validateGetPromptDetails,
  analyticsController.getPromptDetails
);

router.post(
  '/',
  verifyAccessToken(),
  analyticsValidator.validateStartAnalysis,
  analyticsController.startAnalysis
);

router.get(
  '/stream/:lookupId',
  verifyAccessToken(),
  analyticsController.streamAnalysisProgress
);

export default router;
