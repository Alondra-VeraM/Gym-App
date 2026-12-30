import { Router } from 'express';
import {
  getWhatsAppStatusController,
  reconnectWhatsAppController,
  sendRoutineWhatsAppController,
} from '../controllers/whatsapp.controller';
import { requireAuth } from '../middlewares/auth.middleware';

const router = Router();

router.get('/status', getWhatsAppStatusController);
router.post('/reconnect', reconnectWhatsAppController);
router.post('/send-routine', requireAuth, sendRoutineWhatsAppController);

export default router;
