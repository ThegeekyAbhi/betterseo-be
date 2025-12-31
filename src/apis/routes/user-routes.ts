import { Router } from 'express';
import * as userController from '../controllers/user-controller';
import * as validator from '../validator/user-validator';
const router = Router();

// router.get('/', userController.getUsers);
router.post('/', validator.validateCreateUser, userController.createUser);

export default router;
