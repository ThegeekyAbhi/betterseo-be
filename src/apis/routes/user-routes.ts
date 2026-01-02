import { Router } from 'express';
import * as userController from '../controllers/user-controller';
import * as validator from '../validator/user-validator';
import { verifyAccessToken } from '../middleware/auth';
const router = Router();

router.get('/', verifyAccessToken(), userController.getUser);
router.post('/', validator.validateCreateUser, userController.createUser);
router.post('/login', validator.validateLoginUser , userController.loginUser)
export default router;
