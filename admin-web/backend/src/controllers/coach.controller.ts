import { Request, Response } from 'express';
import { getSupabaseClient } from '../config/supabase';
import { askCoach, checkCoachRateLimit, getCoachMode } from '../services/coach.service';

export function getCoachStatusController(_req: Request, res: Response): void {
  res.json({ mode: getCoachMode() });
}

export async function coachChatController(req: Request, res: Response): Promise<void> {
  try {
    const message = String(req.body?.message ?? '').trim();
    if (!message) {
      res.status(400).json({ error: 'Escribe una pregunta o petición para el Coach IA.' });
      return;
    }

    let accessToken: string | undefined;
    let userId: string | undefined;

    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith('Bearer ')) {
      const token = authHeader.slice(7).trim();
      const { data } = await getSupabaseClient().auth.getUser(token);
      if (data.user) {
        accessToken = token;
        userId = data.user.id;
      }
    }

    const rateKey = userId ? `user:${userId}` : `ip:${req.ip ?? 'unknown'}`;
    const limit = checkCoachRateLimit(rateKey);
    if (!limit.allowed) {
      res.status(429).json({ error: limit.retryMessage });
      return;
    }

    const result = await askCoach(message, accessToken, userId);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
}
