import { Response } from 'express';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';
import {
  addUserFavoriteExercise,
  getUserDashboardData,
  listUserFavoriteExercises,
  removeUserFavoriteExercise,
  saveUserProgressSession,
  updateUserMetrics,
  upsertUserSplit,
} from '../services/profile.service';

export async function getProfileDashboardController(
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> {
  try {
    const data = await getUserDashboardData(req.accessToken!, req.user!.id);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
}

export async function updateMetricsController(
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> {
  try {
    const profile = await updateUserMetrics(req.accessToken!, req.user!.id, req.body);
    res.json({ profile });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
}

export async function createProgressController(
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> {
  try {
    const session = await saveUserProgressSession(req.accessToken!, req.user!.id, req.body);
    res.status(201).json({ session });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
}

export async function saveSplitController(
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> {
  try {
    const days = Array.isArray(req.body?.days) ? req.body.days : [];
    const split = await upsertUserSplit(req.accessToken!, req.user!.id, days);
    res.json({ split });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
}

export async function getFavoritesController(
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> {
  try {
    const data = await listUserFavoriteExercises(req.accessToken!, req.user!.id);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
}

export async function addFavoriteController(
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> {
  try {
    const ejercicioId = String(req.body?.ejercicioId ?? '').trim();
    if (!ejercicioId) {
      res.status(400).json({ error: 'ejercicioId es requerido.' });
      return;
    }
    const result = await addUserFavoriteExercise(req.accessToken!, req.user!.id, ejercicioId);
    res.status(201).json(result);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
}

export async function removeFavoriteController(
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> {
  try {
    const ejercicioId = String(req.params.ejercicioId ?? '').trim();
    const result = await removeUserFavoriteExercise(req.accessToken!, req.user!.id, ejercicioId);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
}
