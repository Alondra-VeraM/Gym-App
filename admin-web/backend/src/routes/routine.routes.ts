import { Router } from 'express';
import {
  createRoutineController,
  getMyRoutinesController,
  getOfficialRoutinesController,
} from '../controllers/routine.controller';
import { requireAuth } from '../middlewares/auth.middleware';

const router = Router();

// Público: las rutinas oficiales pueden consultarse sin iniciar sesión
router.get('/official', getOfficialRoutinesController);

// Privado: guardar o consultar rutinas personales requiere sesión
router.get('/mine', requireAuth, getMyRoutinesController);
router.post('/mine', requireAuth, createRoutineController);

export default router;
