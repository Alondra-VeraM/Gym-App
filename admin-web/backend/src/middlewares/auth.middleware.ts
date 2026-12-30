import { Request, Response, NextFunction } from 'express';
import { getSupabaseClient } from '../config/supabase';

export interface AuthenticatedRequest extends Request {
  accessToken?: string;
  user?: {
    id: string;
    email?: string;
    role: string;
  };
}

/** Verifica el Bearer token de Supabase Auth y adjunta la identidad del usuario. */
export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Se requiere iniciar sesión para realizar esta acción.' });
    return;
  }

  const token = header.slice('Bearer '.length).trim();
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data.user) {
      res.status(401).json({ error: 'Sesión inválida o expirada.' });
      return;
    }

    req.accessToken = token;
    req.user = {
      id: data.user.id,
      email: data.user.email,
      role: (data.user.user_metadata?.rol as string) ?? 'usuario',
    };
    next();
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
}

/** Restringe el acceso a roles autorizados (ej. admin, entrenador). */
export function requireRole(...roles: string[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user || !roles.includes(req.user.role)) {
      res.status(403).json({ error: 'No tienes permisos para acceder a este recurso.' });
      return;
    }
    next();
  };
}
