import fs from 'fs';
import path from 'path';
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

// 1. Catálogo local en archivo JSON + refresco en segundo plano cada 6 horas
const LOCAL_EXERCISES_PATH = path.resolve(process.cwd(), 'src/data/exercises.local.json');
const CATALOG_REFRESH_MS = 6 * 60 * 60 * 1000;
let cachedExercises: CatalogExerciseRow[] = [];
let lastSyncedAt = 0;

function readLocalExercisesFile(): CatalogExerciseRow[] {
  try {
    if (fs.existsSync(LOCAL_EXERCISES_PATH)) {
      const raw = fs.readFileSync(LOCAL_EXERCISES_PATH, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed as CatalogExerciseRow[];
    }
  } catch {
    // ignore and fallback to Supabase
  }
  return [];
}

async function getLocalExercises(): Promise<CatalogExerciseRow[]> {
  if (cachedExercises.length === 0) {
    cachedExercises = readLocalExercisesFile();
  }

  const now = Date.now();
  if (cachedExercises.length > 0) {
    // Refresco silencioso en segundo plano cada 6h sin bloquear la petición
    if (now - lastSyncedAt > CATALOG_REFRESH_MS) {
      lastSyncedAt = now;
      void getSupabaseClient()
        .from('ejercicios')
        .select('id, nombre, musculo, tipo_equipo, dificultad, series, repeticiones, tiempo_descanso')
        .order('musculo')
        .then(({ data }) => {
          if (data && data.length > 0) {
            cachedExercises = data as CatalogExerciseRow[];
            try {
              fs.writeFileSync(LOCAL_EXERCISES_PATH, JSON.stringify(data, null, 2));
            } catch {
              // ignore write error
            }
          }
        });
    }
    return cachedExercises;
  }

  const { data } = await getSupabaseClient()
    .from('ejercicios')
    .select('id, nombre, musculo, tipo_equipo, dificultad, series, repeticiones, tiempo_descanso')
    .order('musculo');

  if (data && data.length > 0) {
    cachedExercises = data as CatalogExerciseRow[];
    lastSyncedAt = now;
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

// 3. Selección 100% local de ejercicios (0 tokens enviados del catálogo)
function pickLocalRoutineDraft(
  message: string,
  exercises: CatalogExerciseRow[],
): { label: string; picked: CatalogExerciseRow[] } | null {
  const q = message.toLowerCase();
  const wantsRoutine = /rutina|arma|crea|plan|ejercicios para|entrenamiento|entreno/.test(q);

  const muscleGroups: { keywords: string[]; muscles: string[]; label: string }[] = [
    { keywords: ['gluteo', 'glúteo', 'pompa', 'cadera'], muscles: ['Glúteos', 'Femorales', 'Abductores'], label: 'Glúteo y Femoral' },
    { keywords: ['pecho', 'pectoral', 'empuje', 'push'], muscles: ['Pecho', 'Hombros', 'Tríceps'], label: 'Pecho y Empuje' },
    { keywords: ['espalda', 'dorsal', 'traccion', 'tracción', 'pull', 'trapecio'], muscles: ['Espalda', 'Dorsales', 'Bíceps'], label: 'Espalda y Bíceps' },
    { keywords: ['pierna', 'cuadricep', 'cuádricep', 'femoral', 'aductor', 'abductor', 'pantorrilla'], muscles: ['Cuádriceps', 'Femorales', 'Glúteos', 'Pantorrillas'], label: 'Pierna Completa' },
    { keywords: ['brazo', 'bicep', 'bícep', 'tricep', 'trícep', 'antebrazo'], muscles: ['Bíceps', 'Tríceps', 'Hombros'], label: 'Brazo y Hombro' },
    { keywords: ['hombro', 'deltoide'], muscles: ['Hombros', 'Trapecio'], label: 'Hombro y Trapecio' },
    { keywords: ['abdomen', 'core', 'abs'], muscles: ['Abdomen'], label: 'Core y Abdomen' },
  ];

  const matched = muscleGroups.find((g) => g.keywords.some((k) => q.includes(k)));
  if (!wantsRoutine && !matched) return null;

  const targets = matched?.muscles ?? ['Pecho', 'Espalda', 'Cuádriceps', 'Hombros'];
  const picked: CatalogExerciseRow[] = [];

  for (const m of targets) {
    const candidates = exercises.filter(
      (ex) => ex.musculo.toLowerCase() === m.toLowerCase() && !picked.some((p) => p.id === ex.id),
    );
    picked.push(...candidates.slice(0, 2));
  }

  const finalPicked = (picked.length > 0 ? picked : exercises.slice(0, 4)).slice(0, 5);
  return {
    label: matched ? `Rutina ${matched.label}` : 'Rutina Full Body',
    picked: finalPicked,
  };
}

async function fetchUserContext(accessToken?: string, userId?: string) {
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
        .limit(10),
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
        .limit(10),
      userClient
        .from('ejercicios_favoritos')
        .select('ejercicios(nombre, musculo)')
        .eq('usuario_id', userId)
        .limit(15),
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

  return userContext;
}

function buildMinimalPrompt(
  draft: { label: string; picked: CatalogExerciseRow[] } | null,
  userContext: UserCoachContext | null,
): string {
  let userSection = 'Usuario invitado.';
  if (userContext) {
    const routines =
      userContext.routines.map((r) => `${r.nombre}(${(r.ejercicios ?? []).length}ej)`).join(', ') || 'ninguna';
    const favs = userContext.favorites.map((f) => f.nombre).join(', ') || 'ninguno';
    const sessions =
      userContext.recentSessions.slice(0, 5).map((s) => `${s.fecha}:${s.nombre_sesion}`).join(', ') || '0';
    const split =
      userContext.split
        .map((s) => `${s.dia.slice(0, 3)}:${s.es_descanso ? 'Desc' : 'Ent'}`)
        .join(' ') || 'sin split';

    userSection = `Atleta:${userContext.nombreUsuario ?? 'Usuario'}|${userContext.pesoKg ?? '?'}kg|${userContext.estaturaCm ?? '?'}cm|Obj:${userContext.objetivo ?? 'Hipertrofia'}
Rutinas:${routines}
Split:${split}
Sesiones(${userContext.recentSessions.length}):${sessions}
Favoritos:${favs}`;
  }

  if (!draft) {
    return `Eres Coach IA de WorkOut Black (español, breve y motivador).
${userSection}
Responde SIEMPRE JSON válido: {"reply":"...","suggestedRoutine":null}`;
  }

  const pickedCompact = draft.picked
    .map((e) => `${e.id}|${e.nombre}|${e.series}|${e.repeticiones}|${e.tiempo_descanso}`)
    .join('\n');

  return `Eres Coach IA de WorkOut Black (español, breve y motivador).
${userSection}
Ejercicios ya elegidos del catálogo local para ajustar series/reps/descanso según el atleta:
${pickedCompact}

Responde SIEMPRE JSON válido ajustando si hace falta series, repeticiones o tiempoDescanso (sin cambiar ejercicioId ni nombre):
{
  "reply": "Consejo breve...",
  "suggestedRoutine": {
    "nombre": "${draft.label}",
    "descripcion": "Descripción corta",
    "dias": ["Lunes", "Miércoles", "Viernes"],
    "ejercicios": [
      { "ejercicioId": "id", "nombre": "Nombre", "series": "4 series", "repeticiones": "10-12 reps", "tiempoDescanso": "90 seg" }
    ]
  }
}`;
}

function buildInstantBackupResponse(
  message: string,
  draft: { label: string; picked: CatalogExerciseRow[] } | null,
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

  if (draft && draft.picked.length > 0) {
    return {
      mode: 'local-backup' as const,
      reply: `*(Respuesta instantánea local)* Te armé **${draft.label}** con ${draft.picked.length} ejercicios de nuestro catálogo local. Puedes guardarla directo en **Tus Rutinas**.`,
      suggestedRoutine: {
        nombre: draft.label,
        descripcion: 'Rutina generada desde el catálogo local',
        dias: ['Lunes', 'Miércoles', 'Viernes'],
        ejercicios: draft.picked.map((ex) => ({
          ejercicioId: ex.id,
          nombre: ex.nombre,
          series: ex.series || '4 series',
          repeticiones: ex.repeticiones || '10-12 reps',
          tiempoDescanso: ex.tiempo_descanso || '90 seg',
        })),
      },
    };
  }

  return {
    mode: 'local-backup' as const,
    reply:
      '*(Respuesta instantánea local)* Pídeme una rutina de cualquier músculo (pecho, espalda, glúteo, pierna, brazo) o pregunta por tus rutinas, favoritos y progreso.',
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

  const [exercises, userContext] = await Promise.all([
    getLocalExercises(),
    fetchUserContext(accessToken, userId),
  ]);

  const draft = pickLocalRoutineDraft(message, exercises);
  const systemPrompt = buildMinimalPrompt(draft, userContext);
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
              { role: 'user', parts: [{ text: `${systemPrompt}\n\nPregunta: ${message}` }] },
            ],
            generationConfig: {
              responseMimeType: 'application/json',
              temperature: 0.5,
              maxOutputTokens: 450,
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
          temperature: 0.5,
          max_tokens: 450,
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

  return buildInstantBackupResponse(message, draft, userContext);
}
