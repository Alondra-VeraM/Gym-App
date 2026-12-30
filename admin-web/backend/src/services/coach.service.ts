import { z } from 'zod';
import { env } from '../config/env';
import { getSupabaseClient, getSupabaseUserClient } from '../config/supabase';

const SuggestedExerciseSchema = z.object({
  ejercicioId: z.string(),
  nombre: z.string(),
  series: z.string().default('4 series'),
  repeticiones: z.string().default('10-12 reps'),
  tiempoDescanso: z.string().default('90 seg'),
});

const SuggestedRoutineSchema = z.object({
  nombre: z.string(),
  descripcion: z.string().default('Rutina personalizada creada por Coach IA'),
  dias: z.array(z.string()).min(1).default(['Lunes', 'Miércoles', 'Viernes']),
  ejercicios: z.array(SuggestedExerciseSchema).min(1),
});

const CoachResponseSchema = z.object({
  reply: z.string(),
  suggestedRoutine: SuggestedRoutineSchema.nullable().optional(),
});

export type CoachMode = 'gemini' | 'groq' | 'local-backup' | 'unconfigured';

export function getCoachMode(): CoachMode {
  if (env.geminiApiKey) return 'gemini';
  if (env.groqApiKey) return 'groq';
  return 'unconfigured';
}

interface CatalogExerciseRow {
  id: string;
  nombre: string;
  musculo: string;
  tipo_equipo: string;
  dificultad: string;
  series: string;
  repeticiones: string;
  tiempo_descanso: string;
}

interface UserRoutineRow {
  id: string;
  nombre: string;
  dias: string[] | null;
  ejercicios: { nombre?: string; series?: string; repeticiones?: string }[] | null;
}

interface SplitRow {
  dia: string;
  orden_dia: number;
  es_descanso: boolean;
  rutina_usuario_id: string | null;
  rutina_oficial_id: string | null;
}

interface ProgressRow {
  fecha: string;
  nombre_sesion: string;
  duracion_min: number | null;
  ejercicios_completados: number | null;
}

interface UserCoachContext {
  nombreUsuario?: string;
  pesoKg?: number;
  estaturaCm?: number;
  objetivo?: string;
  routines: UserRoutineRow[];
  split: SplitRow[];
  recentSessions: ProgressRow[];
  favorites: { nombre: string; musculo: string }[];
}

// 1. Caché en memoria del catálogo (TTL: 5 minutos)
const CATALOG_CACHE_TTL_MS = 5 * 60 * 1000;
let cachedExercises: CatalogExerciseRow[] = [];
let cachedAt = 0;

async function getCachedExercises(): Promise<CatalogExerciseRow[]> {
  const now = Date.now();
  if (cachedExercises.length > 0 && now - cachedAt < CATALOG_CACHE_TTL_MS) {
    return cachedExercises;
  }

  const { data } = await getSupabaseClient()
    .from('ejercicios')
    .select('id, nombre, musculo, tipo_equipo, dificultad, series, repeticiones, tiempo_descanso')
    .order('musculo')
    .limit(120);

  if (data && data.length > 0) {
    cachedExercises = data as CatalogExerciseRow[];
    cachedAt = now;
  }
  return cachedExercises;
}

// 2. Rate limiter en memoria por usuario o IP (15 msgs / 10 min y 40 msgs / día)
const WINDOW_10M_MS = 10 * 60 * 1000;
const WINDOW_24H_MS = 24 * 60 * 60 * 1000;
const MAX_PER_10M = 15;
const MAX_PER_24H = 40;

interface RateEntry {
  shortWindowTimestamps: number[];
  dayWindowTimestamps: number[];
}

const rateLimits = new Map<string, RateEntry>();

export function checkCoachRateLimit(clientKey: string): { allowed: boolean; retryMessage?: string } {
  const now = Date.now();
  const entry = rateLimits.get(clientKey) ?? {
    shortWindowTimestamps: [],
    dayWindowTimestamps: [],
  };

  entry.shortWindowTimestamps = entry.shortWindowTimestamps.filter((ts) => now - ts < WINDOW_10M_MS);
  entry.dayWindowTimestamps = entry.dayWindowTimestamps.filter((ts) => now - ts < WINDOW_24H_MS);

  if (entry.shortWindowTimestamps.length >= MAX_PER_10M) {
    rateLimits.set(clientKey, entry);
    return {
      allowed: false,
      retryMessage: 'Alcanzaste el límite de 15 consultas cada 10 minutos. Espera un momento antes de volver a preguntar.',
    };
  }

  if (entry.dayWindowTimestamps.length >= MAX_PER_24H) {
    rateLimits.set(clientKey, entry);
    return {
      allowed: false,
      retryMessage: 'Alcanzaste el límite diario de 40 consultas al Coach IA. Inténtalo de nuevo mañana.',
    };
  }

  entry.shortWindowTimestamps.push(now);
  entry.dayWindowTimestamps.push(now);
  rateLimits.set(clientKey, entry);
  return { allowed: true };
}

// 3. Selección filtrada de ejercicios relevantes para ahorrar ~70% de tokens
function selectRelevantExercises(
  message: string,
  exercises: CatalogExerciseRow[],
): CatalogExerciseRow[] {
  const q = message.toLowerCase();
  const muscleMap: { keywords: string[]; muscles: string[] }[] = [
    { keywords: ['pecho', 'pectoral', 'empuje', 'push'], muscles: ['Pecho', 'Hombros', 'Tríceps'] },
    { keywords: ['espalda', 'dorsal', 'traccion', 'tracción', 'pull', 'trapecio'], muscles: ['Espalda', 'Dorsales', 'Trapecio', 'Bíceps'] },
    { keywords: ['pierna', 'cuadricep', 'cuádricep', 'femoral', 'gluteo', 'glúteo', 'aductor', 'abductor', 'pantorrilla'], muscles: ['Cuádriceps', 'Femorales', 'Glúteos', 'Aductores', 'Abductores', 'Pantorrillas'] },
    { keywords: ['brazo', 'bicep', 'bícep', 'tricep', 'trícep', 'antebrazo'], muscles: ['Bíceps', 'Tríceps', 'Antebrazos', 'Hombros'] },
    { keywords: ['hombro', 'deltoide'], muscles: ['Hombros', 'Trapecio'] },
    { keywords: ['abdomen', 'core', 'abs'], muscles: ['Abdomen'] },
  ];

  const matchedMuscles = new Set<string>();
  for (const group of muscleMap) {
    if (group.keywords.some((kw) => q.includes(kw))) {
      group.muscles.forEach((m) => matchedMuscles.add(m.toLowerCase()));
    }
  }

  if (matchedMuscles.size > 0) {
    const filtered = exercises.filter((e) => matchedMuscles.has(e.musculo.toLowerCase()));
    if (filtered.length > 0) return filtered.slice(0, 32);
  }

  // Pregunta general: máximo 2 ejercicios por grupo muscular (~28 máx)
  const counts = new Map<string, number>();
  const balanced: CatalogExerciseRow[] = [];
  for (const ex of exercises) {
    const key = ex.musculo.toLowerCase();
    const c = counts.get(key) ?? 0;
    if (c < 2) {
      balanced.push(ex);
      counts.set(key, c + 1);
    }
    if (balanced.length >= 28) break;
  }
  return balanced;
}

async function fetchCoachContext(accessToken?: string, userId?: string) {
  const exercises = await getCachedExercises();
  let userContext: UserCoachContext | null = null;

  if (accessToken && userId) {
    const userClient = getSupabaseUserClient(accessToken);
    const [profileRes, routinesRes, splitRes, progressRes, favRes] = await Promise.all([
      userClient
        .from('usuarios')
        .select('nombre_usuario, peso_kg, estatura_cm, objetivo')
        .eq('id', userId)
        .maybeSingle(),
      userClient
        .from('rutinas_usuario')
        .select('id, nombre, dias, ejercicios')
        .eq('usuario_id', userId)
        .order('creado_en', { ascending: false })
        .limit(15),
      userClient
        .from('split_semanal')
        .select('dia, orden_dia, es_descanso, rutina_usuario_id, rutina_oficial_id')
        .eq('usuario_id', userId)
        .order('orden_dia'),
      userClient
        .from('progreso_entrenamientos')
        .select('fecha, nombre_sesion, duracion_min, ejercicios_completados')
        .eq('usuario_id', userId)
        .order('fecha', { ascending: false })
        .limit(15),
      userClient
        .from('ejercicios_favoritos')
        .select('ejercicios(nombre, musculo)')
        .eq('usuario_id', userId)
        .limit(20),
    ]);

    const favorites = (favRes.data ?? [])
      .map((row: { ejercicios?: unknown }) =>
        (Array.isArray(row.ejercicios) ? row.ejercicios[0] : row.ejercicios) as
          | { nombre?: string; musculo?: string }
          | undefined,
      )
      .filter((item): item is { nombre: string; musculo: string } =>
        Boolean(item?.nombre && item?.musculo),
      );

    userContext = {
      nombreUsuario: profileRes.data?.nombre_usuario,
      pesoKg: profileRes.data?.peso_kg ? Number(profileRes.data.peso_kg) : undefined,
      estaturaCm: profileRes.data?.estatura_cm ?? undefined,
      objetivo: profileRes.data?.objetivo ?? undefined,
      routines: (routinesRes.data ?? []) as UserRoutineRow[],
      split: (splitRes.data ?? []) as SplitRow[],
      recentSessions: (progressRes.data ?? []) as ProgressRow[],
      favorites,
    };
  }

  return { exercises, userContext };
}

function buildSystemPrompt(
  relevantExercises: CatalogExerciseRow[],
  userContext: UserCoachContext | null,
): string {
  const catalogSummary = relevantExercises
    .map((e) => `${e.id}|${e.nombre}|${e.musculo}|${e.tipo_equipo}`)
    .join('\n');

  let userSection = 'Usuario invitado (sin sesión iniciada).';
  if (userContext) {
    const routinesSummary =
      userContext.routines.length > 0
        ? userContext.routines
            .map((r) => {
              const exNames = (r.ejercicios ?? []).map((e) => e.nombre).filter(Boolean).join(', ');
              return `  * ${r.nombre} [Días: ${(r.dias ?? []).join(', ') || 'Sin días'}] -> ${exNames || 'sin ejercicios'}`;
            })
            .join('\n')
        : '  * Ninguna rutina guardada aún.';

    const splitSummary =
      userContext.split.length > 0
        ? userContext.split
            .map((s) => `${s.dia}: ${s.es_descanso ? 'Descanso' : s.rutina_usuario_id ?? s.rutina_oficial_id ?? 'Entreno'}`)
            .join(' | ')
        : 'Sin split guardado en BD.';

    const progressSummary =
      userContext.recentSessions.length > 0
        ? userContext.recentSessions
            .slice(0, 7)
            .map((p) => `${p.fecha}: ${p.nombre_sesion}`)
            .join(', ')
        : 'Sin sesiones registradas.';

    const favSummary =
      userContext.favorites.length > 0
        ? userContext.favorites.map((f) => `${f.nombre} (${f.musculo})`).join(', ')
        : 'Ninguno.';

    userSection = `Atleta: ${userContext.nombreUsuario ?? 'Usuario'} | Peso: ${userContext.pesoKg ?? '?'} kg | Estatura: ${userContext.estaturaCm ?? '?'} cm | Objetivo: "${userContext.objetivo ?? 'Hipertrofia'}".
Rutinas (${userContext.routines.length}):
${routinesSummary}
Split: ${splitSummary}
Sesiones (${userContext.recentSessions.length}): ${progressSummary}
Favoritos: ${favSummary}`;
  }

  return `Eres el Coach IA oficial de WorkOut Black. Hablas en español, eres claro y motivador.
${userSection}

Ejercicios disponibles (id|nombre|musculo|equipo):
${catalogSummary}

Responde SIEMPRE en JSON válido:
{
  "reply": "Tu respuesta breve y útil en español.",
  "suggestedRoutine": null
}
Si piden una rutina, incluye "suggestedRoutine" usando SOLO ids y nombres de la lista anterior:
{
  "reply": "Explicación breve...",
  "suggestedRoutine": {
    "nombre": "Nombre de rutina",
    "descripcion": "Descripción corta",
    "dias": ["Lunes", "Miércoles", "Viernes"],
    "ejercicios": [
      { "ejercicioId": "id", "nombre": "Nombre exacto", "series": "4 series", "repeticiones": "10-12 reps", "tiempoDescanso": "90 seg" }
    ]
  }
}`;
}

function buildInstantBackupResponse(
  message: string,
  exercises: CatalogExerciseRow[],
  userContext: UserCoachContext | null,
) {
  const q = message.toLowerCase();

  if (userContext && /favorit|mis rutinas|que rutinas|qué rutinas|tengo guardado|mi split|que me toca|qué me toca|mis datos|peso|estatura|progreso|racha|sesion|sesión/.test(q)) {
    const parts: string[] = [];
    if (/rutina|split|toca/.test(q)) {
      if (userContext.routines.length > 0) {
        parts.push(
          `Tienes **${userContext.routines.length} rutinas guardadas**: ${userContext.routines.map((r) => `**${r.nombre}** (${(r.ejercicios ?? []).length} ejercicios)`).join(', ')}.`,
        );
      } else {
        parts.push('Aún no tienes rutinas personales guardadas en tu cuenta.');
      }
    }
    if (/favorit/.test(q)) {
      parts.push(
        userContext.favorites.length > 0
          ? `Tus ejercicios favoritos son: ${userContext.favorites.map((f) => f.nombre).join(', ')}.`
          : 'Todavía no tienes ejercicios marcados como favoritos.',
      );
    }
    if (/progreso|racha|sesion|sesión|peso|estatura|datos/.test(q)) {
      parts.push(
        `Perfil: **${userContext.pesoKg ?? '?'} kg**, **${userContext.estaturaCm ?? '?'} cm**, objetivo *${userContext.objetivo ?? 'Hipertrofia'}*, y **${userContext.recentSessions.length} sesiones** recientes registradas.`,
      );
    }
    return {
      mode: 'local-backup' as const,
      reply: parts.join('\n\n'),
      suggestedRoutine: null,
    };
  }

  const muscleGroups: { keywords: string[]; muscles: string[]; label: string }[] = [
    { keywords: ['gluteo', 'glúteo', 'pompa', 'cadera'], muscles: ['Glúteos', 'Femorales', 'Abductores'], label: 'Glúteo y Femoral' },
    { keywords: ['pecho', 'pectoral', 'empuje'], muscles: ['Pecho', 'Hombros', 'Tríceps'], label: 'Pecho y Empuje' },
    { keywords: ['espalda', 'dorsal', 'traccion', 'tracción', 'bicep', 'bícep'], muscles: ['Espalda', 'Dorsales', 'Bíceps'], label: 'Espalda y Bíceps' },
    { keywords: ['pierna', 'cuadricep', 'cuádricep', 'femoral', 'pantorrilla'], muscles: ['Cuádriceps', 'Femorales', 'Glúteos', 'Pantorrillas'], label: 'Pierna Completa' },
    { keywords: ['brazo', 'hombro', 'tricep', 'trícep'], muscles: ['Hombros', 'Bíceps', 'Tríceps'], label: 'Brazo y Hombro' },
    { keywords: ['abdomen', 'core', 'abs'], muscles: ['Abdomen'], label: 'Core y Abdomen' },
  ];

  const matched = muscleGroups.find((g) => g.keywords.some((k) => q.includes(k)));
  if (/rutina|arma|crea|plan|ejercicios para|entrenamiento/.test(q) || matched) {
    const targets = matched?.muscles ?? ['Pecho', 'Espalda', 'Cuádriceps', 'Hombros'];
    const picked: CatalogExerciseRow[] = [];
    for (const m of targets) {
      const candidates = exercises.filter(
        (ex) => ex.musculo.toLowerCase() === m.toLowerCase() && !picked.some((p) => p.id === ex.id),
      );
      picked.push(...candidates.slice(0, 2));
    }
    const finalExercises = (picked.length > 0 ? picked : exercises.slice(0, 4)).slice(0, 5);
    const routineName = matched ? `Rutina ${matched.label}` : 'Rutina Full Body';

    return {
      mode: 'local-backup' as const,
      reply: `*(Respuesta instantánea de respaldo)* Te armé **${routineName}** con ${finalExercises.length} ejercicios reales de nuestro catálogo. Puedes guardarla directo en **Tus Rutinas**.`,
      suggestedRoutine:
        finalExercises.length > 0
          ? {
              nombre: routineName,
              descripcion: `Rutina enfocada en ${matched?.label ?? 'cuerpo completo'}`,
              dias: ['Lunes', 'Miércoles', 'Viernes'],
              ejercicios: finalExercises.map((ex) => ({
                ejercicioId: ex.id,
                nombre: ex.nombre,
                series: ex.series || '4 series',
                repeticiones: ex.repeticiones || '10-12 reps',
                tiempoDescanso: ex.tiempo_descanso || '90 seg',
              })),
            }
          : null,
    };
  }

  return {
    mode: 'local-backup' as const,
    reply:
      '*(Respuesta instantánea de respaldo)* Los servidores de Gemini están saturados justo ahora, pero puedes pedirme una rutina de cualquier músculo (pecho, espalda, glúteo, pierna, brazo) o preguntar por tus rutinas, favoritos y progreso.',
    suggestedRoutine: null,
  };
}

export async function askCoach(
  message: string,
  accessToken?: string,
  userId?: string,
) {
  const mode = getCoachMode();
  if (mode === 'unconfigured') {
    throw new Error(
      'Falta configurar GEMINI_API_KEY o GROQ_API_KEY en admin-web/backend/.env para activar el Coach IA.',
    );
  }

  const { exercises, userContext } = await fetchCoachContext(accessToken, userId);
  const relevantExercises = selectRelevantExercises(message, exercises);
  const systemPrompt = buildSystemPrompt(relevantExercises, userContext);
  let rawJsonText = '';
  let activeProvider: 'gemini' | 'groq' = mode === 'groq' ? 'groq' : 'gemini';

  if (env.geminiApiKey) {
    const models = ['gemini-3.5-flash-lite', 'gemini-flash-lite-latest'];
    for (const model of models) {
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(env.geminiApiKey)}`;
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: AbortSignal.timeout(6500),
          body: JSON.stringify({
            contents: [
              { role: 'user', parts: [{ text: `${systemPrompt}\n\nPregunta del usuario: ${message}` }] },
            ],
            generationConfig: {
              responseMimeType: 'application/json',
              temperature: 0.6,
              maxOutputTokens: 700,
            },
          }),
        });

        if (res.ok) {
          const data = (await res.json()) as {
            candidates?: { content?: { parts?: { text?: string }[] } }[];
          };
          rawJsonText = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
          activeProvider = 'gemini';
          break;
        }
      } catch {
        // try next model / fallback
      }
    }
  }

  if (!rawJsonText && env.groqApiKey) {
    try {
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${env.groqApiKey}`,
        },
        signal: AbortSignal.timeout(8000),
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: message },
          ],
          temperature: 0.6,
          max_tokens: 700,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          choices?: { message?: { content?: string } }[];
        };
        rawJsonText = data.choices?.[0]?.message?.content ?? '';
        activeProvider = 'groq';
      }
    } catch {
      // fallback below
    }
  }

  if (rawJsonText) {
    try {
      const parsed = CoachResponseSchema.parse(JSON.parse(rawJsonText));
      return {
        mode: activeProvider,
        reply: parsed.reply,
        suggestedRoutine: parsed.suggestedRoutine ?? null,
      };
    } catch {
      // fallback below if JSON parse fails
    }
  }

  return buildInstantBackupResponse(message, exercises, userContext);
}
