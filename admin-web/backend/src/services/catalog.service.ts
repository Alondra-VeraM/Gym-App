import { isSupabaseConfigured } from '../config/env';
import { getSupabaseClient } from '../config/supabase';

const MUSCLE_SEARCH_ALIASES: Record<string, string[]> = {
  Aductores: ['Aductores', 'Aductores y Abductores'],
  Abductores: ['Abductores', 'Aductores y Abductores'],
  Dorsales: ['Dorsales', 'Espalda'],
  Trapecio: ['Trapecio', 'Espalda'],
  Piernas: ['Cuádriceps', 'Femorales', 'Glúteos', 'Pantorrillas', 'Aductores'],
};

export async function listExercises(muscle?: string, search?: string) {
  if (!isSupabaseConfigured()) {
    return [];
  }

  const supabase = getSupabaseClient();
  let query = supabase
    .from('ejercicios')
    .select('*, maquinas(nombre)')
    .order('nombre');

  if (muscle) {
    const terms = MUSCLE_SEARCH_ALIASES[muscle] ?? [muscle];
    const orFilter = terms
      .map((term) => `musculo.ilike.%${term}%,musculo_principal.ilike.%${term}%`)
      .join(',');
    query = query.or(orFilter);
  }

  if (search) {
    query = query.ilike('nombre', `%${search}%`);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);

  return (data ?? []).map((row: Record<string, unknown> & { maquinas?: { nombre?: string } | null }) => ({
    ...row,
    maquina_nombre: row.maquinas?.nombre ?? null,
  }));
}

export async function listMachines() {
  if (!isSupabaseConfigured()) {
    return [];
  }

  const supabase = getSupabaseClient();
  const { data, error } = await supabase.from('maquinas').select('*').order('nombre');
  if (error) throw new Error(error.message);
  return data;
}
