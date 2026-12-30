import { Request, Response } from 'express';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';
import {
  createUserRoutine,
  deleteUserRoutine,
  listOfficialRoutines,
  listUserRoutines,
  updateUserRoutine,
} from '../services/routine.service';
import { saveRoutineSchema } from '../validators/routine.validator';

export async function getOfficialRoutinesController(req: Request, res: Response): Promise<void> {
  try {
    const muscle = typeof req.query.muscle === 'string' ? req.query.muscle : undefined;
    const routines = await listOfficialRoutines(muscle);
    res.json({ routines });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
}

export async function getMyRoutinesController(
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> {
  try {
    const routines = await listUserRoutines(req.accessToken!, req.user!.id);
    res.json({ routines });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
}

export async function createRoutineController(
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> {
  const parsed = saveRoutineSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Datos inválidos.' });
    return;
  }

  try {
    const routine = await createUserRoutine(req.accessToken!, req.user!.id, parsed.data);
    res.status(201).json({ routine });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
}

export async function updateRoutineController(
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> {
  const parsed = saveRoutineSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Datos inválidos.' });
    return;
  }

  try {
    const routine = await updateUserRoutine(
      req.accessToken!,
      req.user!.id,
      String(req.params.id),
      parsed.data,
    );
    res.json({ routine });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
}

export async function deleteRoutineController(
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> {
  try {
    const result = await deleteUserRoutine(
      req.accessToken!,
      req.user!.id,
      String(req.params.id),
    );
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
}
