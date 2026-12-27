import { Router } from 'express';
import {
  loginController,
  meController,
  recoverController,
  registerController,
  updatePasswordController,
} from './auth.controller';
import { requireAuth } from '../middlewares/auth.middleware';

const router = Router();

router.post('/login', loginController);
router.post('/register', registerController);
router.post('/recover', recoverController);
router.post('/reset-password', updatePasswordController);
router.get('/me', requireAuth, meController);

export default router;
