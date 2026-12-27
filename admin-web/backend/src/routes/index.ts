import { Router } from 'express';
import authRoutes from '../auth/auth.routes';
import catalogRoutes from './catalog.routes';
import routineRoutes from './routine.routes';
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

export default router;
