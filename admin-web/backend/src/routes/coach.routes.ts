import { Router } from 'express';
import { coachChatController, getCoachStatusController } from '../controllers/coach.controller';

const router = Router();

router.get('/status', getCoachStatusController);
router.post('/chat', coachChatController);

export default router;
