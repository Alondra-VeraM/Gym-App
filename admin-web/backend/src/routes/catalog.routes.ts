import { Router } from 'express';
import {
  getExercisesController,
  getMachinesController,
} from '../controllers/catalog.controller';

const router = Router();

router.get('/exercises', getExercisesController);
router.get('/machines', getMachinesController);

export default router;
