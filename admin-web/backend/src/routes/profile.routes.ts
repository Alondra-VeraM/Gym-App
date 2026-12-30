import { Router } from 'express';
import {
  addFavoriteController,
  createProgressController,
  getFavoritesController,
  getProfileDashboardController,
  removeFavoriteController,
  saveSplitController,
  updateMetricsController,
} from '../controllers/profile.controller';
import { requireAuth } from '../middlewares/auth.middleware';

const router = Router();

router.use(requireAuth);
router.get('/', getProfileDashboardController);
router.put('/metrics', updateMetricsController);
router.put('/split', saveSplitController);
router.post('/progress', createProgressController);
router.get('/favorites', getFavoritesController);
router.post('/favorites', addFavoriteController);
router.delete('/favorites/:ejercicioId', removeFavoriteController);

export default router;
