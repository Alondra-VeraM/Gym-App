import { Router } from 'express';
import authRoutes from '../auth/auth.routes';
import catalogRoutes from './catalog.routes';
import routineRoutes from './routine.routes';
import profileRoutes from './profile.routes';
import whatsappRoutes from './whatsapp.routes';
import coachRoutes from './coach.routes';
import { isSupabaseConfigured } from '../config/env';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'gymvett-backend',
    supabaseConfigured: isSupabaseConfigured(),
  });
});

router.use('/auth', authRoutes);
router.use('/catalog', catalogRoutes);
router.use('/routines', routineRoutes);
router.use('/profile', profileRoutes);
router.use('/whatsapp', whatsappRoutes);
router.use('/coach', coachRoutes);

export default router;
