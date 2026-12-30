import { Response } from 'express';
import { getSupabaseUserClient } from '../config/supabase';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';
import {
  getWhatsAppStatus,
  initWhatsApp,
  sendWhatsAppMessage,
} from '../services/whatsapp.service';

interface RoutineExercisePayload {
  nombre: string;
  series?: string;
  repeticiones?: string;
  tiempoDescanso?: string;
}

export async function getWhatsAppStatusController(
  _req: AuthenticatedRequest,
  res: Response,
): Promise<void> {
  const status = getWhatsAppStatus();
  if (status.status === 'disconnected') {
    void initWhatsApp();
  }
  res.json(status);
}

export async function reconnectWhatsAppController(
  _req: AuthenticatedRequest,
  res: Response,
): Promise<void> {
  await initWhatsApp(true);
  res.json(getWhatsAppStatus());
}

export async function sendRoutineWhatsAppController(
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> {
  try {
    const phone = String(req.body?.phone ?? '').trim();
    const routineId = String(req.body?.routineId ?? '').trim();

    if (phone.replace(/\D/g, '').length < 10) {
      res.status(400).json({ error: 'Ingresa un número de WhatsApp válido (10 dígitos o más).' });
      return;
    }

    const supabase = getSupabaseUserClient(req.accessToken!);
    let routineData = req.body?.routine as
      | { nombre: string; dias?: string[]; ejercicios?: RoutineExercisePayload[] }
      | undefined;

    if (routineId) {
      const { data, error } = await supabase
        .from('rutinas_usuario')
        .select('nombre, dias, ejercicios')
        .eq('id', routineId)
        .eq('usuario_id', req.user!.id)
        .maybeSingle();

      if (error) {
        res.status(500).json({ error: error.message });
        return;
      }
      if (data) {
        routineData = data as {
          nombre: string;
          dias?: string[];
          ejercicios?: RoutineExercisePayload[];
        };
      }
    }

    if (!routineData?.nombre) {
      res.status(404).json({ error: 'No se encontró la rutina a enviar.' });
      return;
    }

    const exercises = Array.isArray(routineData.ejercicios) ? routineData.ejercicios : [];
    const lines = [
      `🏋️ *WorkOut Black — Tu Rutina: ${routineData.nombre}*`,
      routineData.dias && routineData.dias.length > 0
        ? `📅 *Días:* ${routineData.dias.join(', ')}`
        : '',
      '',
      ...(exercises.length > 0
        ? exercises.map(
            (ex, idx) =>
              `${idx + 1}. *${ex.nombre}* — ${ex.series ?? '4 series'} · ${ex.repeticiones ?? '10-12 reps'} (Descanso: ${ex.tiempoDescanso ?? '90 seg'})`,
          )
        : ['(Sin ejercicios registrados todavía)']),
      '',
      '¡A darle con todo! 💪',
    ].filter((line, idx, arr) => line !== '' || (idx > 0 && arr[idx - 1] !== ''));

    const jid = await sendWhatsAppMessage(phone, lines.join('\n'));

    // Guardado best-effort del teléfono en usuarios si existe la columna
    await supabase.from('usuarios').update({ telefono: phone }).eq('id', req.user!.id);

    res.json({ ok: true, jid, message: `Rutina "${routineData.nombre}" enviada por WhatsApp.` });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
}
