import { Request, Response } from 'express';
import {
  authCredentialsSchema,
  loginCredentialsSchema,
  resetPasswordSchema,
} from '../validators/routine.validator';
import {
  loginWithIdentifier,
  registerWithEmail,
  sendPasswordRecovery,
  updatePasswordWithToken,
} from './auth.service';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';

export async function loginController(req: Request, res: Response): Promise<void> {
  const parsed = loginCredentialsSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Datos de acceso inválidos.' });
    return;
  }

  try {
    const result = await loginWithIdentifier(parsed.data.identifier, parsed.data.password);
    res.json({
      user: result.user,
      session: result.session,
    });
  } catch (err) {
    res.status(401).json({ error: (err as Error).message });
  }
}

export async function registerController(req: Request, res: Response): Promise<void> {
  const parsed = authCredentialsSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Datos de registro inválidos.' });
    return;
  }

  try {
    const result = await registerWithEmail(
      parsed.data.email,
      parsed.data.password,
      parsed.data.nombreUsuario,
    );
    res.status(201).json({
      user: result.user,
      session: result.session,
    });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
}

export async function recoverController(req: Request, res: Response): Promise<void> {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
  const redirectTo = typeof req.body?.redirectTo === 'string' ? req.body.redirectTo : undefined;
  if (!email || !email.includes('@')) {
    res.status(400).json({ error: 'Ingresa un correo electrónico válido.' });
    return;
  }

  try {
    const result = await sendPasswordRecovery(email, redirectTo);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
}

export async function updatePasswordController(req: Request, res: Response): Promise<void> {
  const parsed = resetPasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Datos inválidos.' });
    return;
  }

  try {
    const result = await updatePasswordWithToken(
      parsed.data.accessToken,
      parsed.data.newPassword,
    );
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
}

export function meController(req: AuthenticatedRequest, res: Response): void {
  res.json({ user: req.user });
}
