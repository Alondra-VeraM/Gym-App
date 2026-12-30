import { getSupabaseUserClient } from '../config/supabase';

export async function getUserDashboardData(accessToken: string, userId: string) {
  const supabase = getSupabaseUserClient(accessToken);

  const [profileRes, splitRes, progressRes] = await Promise.all([
    supabase.from('usuarios').select('*').eq('id', userId).maybeSingle(),
    supabase.from('split_semanal').select('*').eq('usuario_id', userId).order('orden_dia'),
    supabase
      .from('progreso_entrenamientos')
      .select('*')
      .eq('usuario_id', userId)
      .order('fecha', { ascending: false })
      .limit(60),
  ]);

  if (profileRes.error) throw new Error(profileRes.error.message);
  if (splitRes.error) throw new Error(splitRes.error.message);
  if (progressRes.error) throw new Error(progressRes.error.message);

  return {
    profile: profileRes.data,
    split: splitRes.data ?? [],
    progress: progressRes.data ?? [],
  };
}

export async function updateUserMetrics(
  accessToken: string,
  userId: string,
  payload: { peso_kg?: number; estatura_cm?: number; objetivo?: string },
) {
  const supabase = getSupabaseUserClient(accessToken);
  const { data, error } = await supabase
    .from('usuarios')
    .update(payload)
    .eq('id', userId)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data;
}

export async function saveUserProgressSession(
  accessToken: string,
  userId: string,
  payload: {
    nombre_sesion: string;
    fecha?: string;
    duracion_min?: number;
    ejercicios_completados?: number;
    notas?: unknown[];
  },
) {
  const supabase = getSupabaseUserClient(accessToken);
  const { data, error } = await supabase
    .from('progreso_entrenamientos')
    .insert({
      id: `prog-${Date.now()}`,
      usuario_id: userId,
      nombre_sesion: payload.nombre_sesion,
      fecha: payload.fecha ?? new Date().toISOString().slice(0, 10),
      duracion_min: payload.duracion_min ?? 45,
      ejercicios_completados: payload.ejercicios_completados ?? 0,
      notas: payload.notas ?? [],
    })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data;
}

export async function upsertUserSplit(
  accessToken: string,
  userId: string,
  days: { dia: string; orden_dia: number; es_descanso: boolean; rutina_usuario_id?: string | null }[],
) {
  const supabase = getSupabaseUserClient(accessToken);
  const rows = days.map((d) => ({
    usuario_id: userId,
    dia: d.dia,
    orden_dia: d.orden_dia,
    es_descanso: d.es_descanso,
    rutina_usuario_id: d.rutina_usuario_id ?? null,
    actualizado_en: new Date().toISOString(),
  }));

  const { data, error } = await supabase
    .from('split_semanal')
    .upsert(rows, { onConflict: 'usuario_id,dia' })
    .select();
  if (error) throw new Error(error.message);
  return data;
}

export async function listUserFavoriteExercises(accessToken: string, userId: string) {
  const supabase = getSupabaseUserClient(accessToken);
  const { data, error } = await supabase
    .from('ejercicios_favoritos')
    .select('ejercicio_id, creado_en, ejercicios(*)')
    .eq('usuario_id', userId)
    .order('creado_en', { ascending: false });

  if (error) throw new Error(error.message);

  const rows = data ?? [];
  const favorites = rows
    .map((row: { ejercicios?: unknown }) =>
      Array.isArray(row.ejercicios) ? row.ejercicios[0] : row.ejercicios,
    )
    .filter(Boolean);

  return {
    favoriteIds: rows.map((row: { ejercicio_id: string }) => row.ejercicio_id),
    favorites,
  };
}

export async function addUserFavoriteExercise(
  accessToken: string,
  userId: string,
  ejercicioId: string,
) {
  const supabase = getSupabaseUserClient(accessToken);
  const { error } = await supabase
    .from('ejercicios_favoritos')
    .upsert(
      { usuario_id: userId, ejercicio_id: ejercicioId },
      { onConflict: 'usuario_id,ejercicio_id', ignoreDuplicates: true },
    );

  if (error) throw new Error(error.message);
  return { ejercicioId, isFavorite: true };
}

export async function removeUserFavoriteExercise(
  accessToken: string,
  userId: string,
  ejercicioId: string,
) {
  const supabase = getSupabaseUserClient(accessToken);
  const { error } = await supabase
    .from('ejercicios_favoritos')
    .delete()
    .eq('usuario_id', userId)
    .eq('ejercicio_id', ejercicioId);

  if (error) throw new Error(error.message);
  return { ejercicioId, isFavorite: false };
}
