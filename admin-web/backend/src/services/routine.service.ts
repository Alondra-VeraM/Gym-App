import { isSupabaseConfigured } from '../config/env';
import { getSupabaseClient, getSupabaseUserClient } from '../config/supabase';

export async function listOfficialRoutines(muscle?: string) {
  if (!isSupabaseConfigured()) {
    return [];
  }

  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('rutinas_oficiales')
    .select('*')
    .eq('activa', true)
    .order('nombre');
  if (error) throw new Error(error.message);

  const mapped = (data ?? []).map((r: { ejercicios?: unknown[]; musculos?: string[] }) => ({
    ...r,
    ejerciciosCount: Array.isArray(r.ejercicios) ? r.ejercicios.length : 0,
  }));

  if (!muscle) return mapped;
  return mapped.filter((r) =>
    (r.musculos ?? []).some((m) => m.toLowerCase() === muscle.toLowerCase()),
  );
}

export async function listUserRoutines(accessToken: string, userId: string) {
  const supabase = getSupabaseUserClient(accessToken);
  const { data, error } = await supabase
    .from('rutinas_usuario')
    .select('*')
    .eq('usuario_id', userId)
    .order('creado_en', { ascending: false });
  if (error) throw new Error(error.message);
  return data;
}

export async function createUserRoutine(
  accessToken: string,
  userId: string,
  payload: Record<string, unknown>,
) {
  const supabase = getSupabaseUserClient(accessToken);
  const { data, error } = await supabase
    .from('rutinas_usuario')
    .insert({
      id: `rut-${Date.now()}`,
      usuario_id: userId,
      ...payload,
    })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data;
}

export async function updateUserRoutine(
  accessToken: string,
  userId: string,
  routineId: string,
  payload: Record<string, unknown>,
) {
  const supabase = getSupabaseUserClient(accessToken);
  const { data, error } = await supabase
    .from('rutinas_usuario')
    .update({
      ...payload,
      actualizado_en: new Date().toISOString(),
    })
    .eq('id', routineId)
    .eq('usuario_id', userId)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data;
}

export async function deleteUserRoutine(
  accessToken: string,
  userId: string,
  routineId: string,
) {
  const supabase = getSupabaseUserClient(accessToken);
  const { error } = await supabase
    .from('rutinas_usuario')
    .delete()
    .eq('id', routineId)
    .eq('usuario_id', userId);
  if (error) throw new Error(error.message);
  return { deleted: true };
}
