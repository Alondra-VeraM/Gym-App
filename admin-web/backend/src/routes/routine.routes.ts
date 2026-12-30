import { Router } from 'express';
import {
  createRoutineController,
  deleteRoutineController,
  getMyRoutinesController,
  getOfficialRoutinesController,
  updateRoutineController,
} from '../controllers/routine.controller';
import { requireAuth } from '../middlewares/auth.middleware';

const router = Router();

// Público: las rutinas oficiales pueden consultarse sin iniciar sesión
router.get('/official', getOfficialRoutinesController);

// Privado: gestionar rutinas personales requiere sesión
router.get('/mine', requireAuth, getMyRoutinesController);
router.post('/mine', requireAuth, createRoutineController);
router.put('/mine/:id', requireAuth, updateRoutineController);
router.delete('/mine/:id', requireAuth, deleteRoutineController);

export default router;
