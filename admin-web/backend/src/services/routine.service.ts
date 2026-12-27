import { isSupabaseConfigured } from '../config/env';
import { getSupabaseAdminClient, getSupabaseClient } from '../config/supabase';

const FALLBACK_OFFICIAL_ROUTINES = [
  {
    id: 'of-empuje',
    nombre: 'Empuje',
    etiqueta: 'HIPERTROFIA',
    musculos: ['Pecho', 'Hombros', 'Tríceps'],
    ejerciciosCount: 5,
    descripcion: 'Rutina oficial enfocada en pecho, hombro anterior y tríceps.',
    ejercicios: [
      { ejercicioId: 'ex-pecho-1', nombre: 'Press de Banca Plano', series: '4 series', repeticiones: '8-10 reps', tiempoDescanso: '90 seg' },
      { ejercicioId: 'ex-pecho-2', nombre: 'Aperturas en Peck Deck', series: '3 series', repeticiones: '12-15 reps', tiempoDescanso: '60 seg' },
      { ejercicioId: 'ex-hombro-1', nombre: 'Press Militar con Mancuernas', series: '4 series', repeticiones: '10 reps', tiempoDescanso: '90 seg' },
    ],
  },
  {
    id: 'of-traccion',
    nombre: 'Tracción',
    etiqueta: 'HIPERTROFIA',
    musculos: ['Espalda', 'Dorsales', 'Trapecio', 'Bíceps'],
    ejerciciosCount: 5,
    descripcion: 'Rutina oficial enfocada en dorsales, espalda alta y bíceps.',
    ejercicios: [
      { ejercicioId: 'ex-espalda-1', nombre: 'Jalón al Pecho en Polea', series: '4 series', repeticiones: '10-12 reps', tiempoDescanso: '90 seg' },
      { ejercicioId: 'ex-bicep-1', nombre: 'Curl de Bíceps en Barra Z', series: '3 series', repeticiones: '10-12 reps', tiempoDescanso: '60 seg' },
    ],
  },
  {
    id: 'of-pierna',
    nombre: 'Pierna',
    etiqueta: 'TREN INFERIOR',
    musculos: ['Cuádriceps', 'Glúteos', 'Femorales', 'Pantorrillas'],
    ejerciciosCount: 5,
    descripcion: 'Rutina oficial completa para tren inferior.',
    ejercicios: [
      { ejercicioId: 'ex-pierna-1', nombre: 'Prensa de Piernas 45°', series: '4 series', repeticiones: '12 reps', tiempoDescanso: '120 seg' },
      { ejercicioId: 'ex-gluteo-1', nombre: 'Hip Thrust en Máquina', series: '4 series', repeticiones: '10-12 reps', tiempoDescanso: '90 seg' },
    ],
  },
];

export async function listOfficialRoutines(muscle?: string) {
  if (!isSupabaseConfigured()) {
    if (!muscle) return FALLBACK_OFFICIAL_ROUTINES;
    return FALLBACK_OFFICIAL_ROUTINES.filter((r) =>
      r.musculos.some((m) => m.toLowerCase() === muscle.toLowerCase()),
    );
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

export async function listUserRoutines(userId: string) {
  const supabase = getSupabaseAdminClient();
  const { data, error } = await supabase
    .from('rutinas_usuario')
    .select('*')
    .eq('usuario_id', userId)
    .order('creado_en', { ascending: false });
  if (error) throw new Error(error.message);
  return data;
}

export async function createUserRoutine(userId: string, payload: Record<string, unknown>) {
  const supabase = getSupabaseAdminClient();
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
