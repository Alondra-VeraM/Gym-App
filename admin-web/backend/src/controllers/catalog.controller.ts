import { Request, Response } from 'express';
import { listExercises, listMachines } from '../services/catalog.service';

export async function getExercisesController(req: Request, res: Response): Promise<void> {
  try {
    const muscle = typeof req.query.muscle === 'string' ? req.query.muscle : undefined;
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    const exercises = await listExercises(muscle, search);
    res.json({ exercises });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
}

export async function getMachinesController(_req: Request, res: Response): Promise<void> {
  try {
    const machines = await listMachines();
    res.json({ machines });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
}
