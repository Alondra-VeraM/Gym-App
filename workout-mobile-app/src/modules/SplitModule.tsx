import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Bed,
  Bookmark,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Cloud,
  Dumbbell,
  Edit3,
  Flame,
  MessageCircle,
  Play,
  Plus,
  Repeat,
  RotateCw,
  Search,
  Star,
  TrendingUp,
  X,
  Zap,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import {
  EditableRoutine,
  RoutineCreatorModal,
  RoutineExerciseDraft,
} from '../components/RoutineCreatorModal';
import { ExerciseItem } from '../types/workout';

interface SplitDay {
  dia: string;
  rutinaNombre: string | null;
  ejerciciosCount: number;
  es_descanso: boolean;
}

interface FamousSplitPreset {
  id: string;
  nombre: string;
  dias: SplitDay[];
}

interface WorkoutLog {
  date: string;
  routineName: string;
}

interface UserMetrics {
  edad: number;
  pesoKg: number;
  alturaM: number;
  grasaPct: number;
  ultimaMedicion: string;
}

interface UserRoutineItem {
  id: string;
  nombre: string;
  descripcion?: string;
  dias?: string[];
  ejercicios?: RoutineExerciseDraft[];
}

const ROUTINE_CATALOG = [
  { id: 'rut-wo-empuje', nombre: 'Empuje', ejerciciosCount: 5 },
  { id: 'rut-wo-traccion', nombre: 'Tracción', ejerciciosCount: 5 },
  { id: 'rut-wo-pierna', nombre: 'Pierna', ejerciciosCount: 5 },
  { id: 'rut-wo-torso', nombre: 'Torso Completo', ejerciciosCount: 6 },
  { id: 'rut-wo-brazo-hombro', nombre: 'Brazo & Hombro', ejerciciosCount: 5 },
  { id: 'rut-wo-full-body', nombre: 'Full Body', ejerciciosCount: 6 },
  { id: 'rut-wo-gluteo-isquios', nombre: 'Glúteo & Isquios', ejerciciosCount: 5 },
];

const FAMOUS_SPLITS: FamousSplitPreset[] = [
  {
    id: 'split-ppl-6d',
    nombre: 'PPL Clásico (6 Días)',
    dias: [
      { dia: 'Lunes', rutinaNombre: 'Empuje', ejerciciosCount: 5, es_descanso: false },
      { dia: 'Martes', rutinaNombre: 'Tracción', ejerciciosCount: 5, es_descanso: false },
      { dia: 'Miércoles', rutinaNombre: 'Pierna', ejerciciosCount: 5, es_descanso: false },
      { dia: 'Jueves', rutinaNombre: 'Empuje', ejerciciosCount: 5, es_descanso: false },
      { dia: 'Viernes', rutinaNombre: 'Tracción', ejerciciosCount: 5, es_descanso: false },
      { dia: 'Sábado', rutinaNombre: 'Pierna', ejerciciosCount: 5, es_descanso: false },
      { dia: 'Domingo', rutinaNombre: null, ejerciciosCount: 0, es_descanso: true },
    ],
  },
  {
    id: 'split-ppl-3d',
    nombre: 'PPL Eficiente (3 Días)',
    dias: [
      { dia: 'Lunes', rutinaNombre: 'Empuje', ejerciciosCount: 5, es_descanso: false },
      { dia: 'Martes', rutinaNombre: null, ejerciciosCount: 0, es_descanso: true },
      { dia: 'Miércoles', rutinaNombre: 'Tracción', ejerciciosCount: 5, es_descanso: false },
      { dia: 'Jueves', rutinaNombre: null, ejerciciosCount: 0, es_descanso: true },
      { dia: 'Viernes', rutinaNombre: 'Pierna', ejerciciosCount: 5, es_descanso: false },
      { dia: 'Sábado', rutinaNombre: null, ejerciciosCount: 0, es_descanso: true },
      { dia: 'Domingo', rutinaNombre: null, ejerciciosCount: 0, es_descanso: true },
    ],
  },
  {
    id: 'split-arnold-6d',
    nombre: 'Arnold Split (6 Días)',
    dias: [
      { dia: 'Lunes', rutinaNombre: 'Torso Completo', ejerciciosCount: 6, es_descanso: false },
      { dia: 'Martes', rutinaNombre: 'Brazo & Hombro', ejerciciosCount: 5, es_descanso: false },
      { dia: 'Miércoles', rutinaNombre: 'Pierna', ejerciciosCount: 5, es_descanso: false },
      { dia: 'Jueves', rutinaNombre: 'Torso Completo', ejerciciosCount: 6, es_descanso: false },
      { dia: 'Viernes', rutinaNombre: 'Brazo & Hombro', ejerciciosCount: 5, es_descanso: false },
      { dia: 'Sábado', rutinaNombre: 'Pierna', ejerciciosCount: 5, es_descanso: false },
      { dia: 'Domingo', rutinaNombre: null, ejerciciosCount: 0, es_descanso: true },
    ],
  },
  {
    id: 'split-torso-pierna-4d',
    nombre: 'Torso - Pierna (4 Días)',
    dias: [
      { dia: 'Lunes', rutinaNombre: 'Torso Completo', ejerciciosCount: 6, es_descanso: false },
      { dia: 'Martes', rutinaNombre: 'Pierna', ejerciciosCount: 5, es_descanso: false },
      { dia: 'Miércoles', rutinaNombre: null, ejerciciosCount: 0, es_descanso: true },
      { dia: 'Jueves', rutinaNombre: 'Torso Completo', ejerciciosCount: 6, es_descanso: false },
      { dia: 'Viernes', rutinaNombre: 'Pierna', ejerciciosCount: 5, es_descanso: false },
      { dia: 'Sábado', rutinaNombre: null, ejerciciosCount: 0, es_descanso: true },
      { dia: 'Domingo', rutinaNombre: null, ejerciciosCount: 0, es_descanso: true },
    ],
  },
  {
    id: 'split-fullbody-3d',
    nombre: 'Full Body (3 Días)',
    dias: [
      { dia: 'Lunes', rutinaNombre: 'Full Body', ejerciciosCount: 6, es_descanso: false },
      { dia: 'Martes', rutinaNombre: null, ejerciciosCount: 0, es_descanso: true },
      { dia: 'Miércoles', rutinaNombre: 'Full Body', ejerciciosCount: 6, es_descanso: false },
      { dia: 'Jueves', rutinaNombre: null, ejerciciosCount: 0, es_descanso: true },
      { dia: 'Viernes', rutinaNombre: 'Full Body', ejerciciosCount: 6, es_descanso: false },
      { dia: 'Sábado', rutinaNombre: null, ejerciciosCount: 0, es_descanso: true },
      { dia: 'Domingo', rutinaNombre: null, ejerciciosCount: 0, es_descanso: true },
    ],
  },
];

const SPLIT_STORAGE_KEY = 'workout_guest_weekly_split_v2';
const LOGS_STORAGE_KEY = 'workout_progress_logs_v2';
const METRICS_STORAGE_KEY = 'workout_user_metrics_v2';
const DAY_NAMES = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const SHORT_DAYS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

function toLocalDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function SplitModule() {
  const { user, openAuthModal } = useAuth();

  const [split, setSplit] = useState<SplitDay[]>(() => {
    try {
      const saved = localStorage.getItem(SPLIT_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as SplitDay[];
        if (Array.isArray(parsed) && parsed.length === 7) return parsed;
      }
    } catch {
      // ignore
    }
    return FAMOUS_SPLITS[0].dias;
  });

  const [logs, setLogs] = useState<WorkoutLog[]>(() => {
    try {
      const saved = localStorage.getItem(LOGS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as WorkoutLog[];
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return [];
  });

  const [metrics, setMetrics] = useState<UserMetrics>(() => {
    try {
      const saved = localStorage.getItem(METRICS_STORAGE_KEY);
      if (saved) return JSON.parse(saved) as UserMetrics;
    } catch {
      // ignore
    }
    return {
      edad: 24,
      pesoKg: 72.4,
      alturaM: 1.74,
      grasaPct: 16.8,
      ultimaMedicion: 'Sin actualizar',
    };
  });

  const [userRoutines, setUserRoutines] = useState<UserRoutineItem[]>([]);
  const [loadingRoutines, setLoadingRoutines] = useState(false);
  const [creatorOpen, setCreatorOpen] = useState(false);
  const [editingRoutine, setEditingRoutine] = useState<EditableRoutine | null>(null);
  const [creatorInitialExercise, setCreatorInitialExercise] = useState<ExerciseItem | null>(null);
  const [exerciseSearch, setExerciseSearch] = useState('');
  const [selectedMuscleFilter, setSelectedMuscleFilter] = useState<string>('Todos');
  const [muscleMenuOpen, setMuscleMenuOpen] = useState(false);
  const [showFavoritesPanel, setShowFavoritesPanel] = useState(false);
  const [favoriteExercises, setFavoriteExercises] = useState<ExerciseItem[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [catalogExercises, setCatalogExercises] = useState<ExerciseItem[]>([]);
  const [loadingFavorites, setLoadingFavorites] = useState(false);
  const [whatsAppRoutine, setWhatsAppRoutine] = useState<UserRoutineItem | null>(null);
  const [whatsAppPhone, setWhatsAppPhone] = useState(() => localStorage.getItem('gymvett_wa_phone') ?? '');
  const [whatsAppStatus, setWhatsAppStatus] = useState<{
    status: 'disconnected' | 'connecting' | 'qr' | 'connected';
    qrDataUrl: string | null;
    connectedPhone: string | null;
    lastError: string | null;
  }>({ status: 'disconnected', qrDataUrl: null, connectedPhone: null, lastError: null });
  const [sendingWhatsApp, setSendingWhatsApp] = useState(false);
  const [whatsAppError, setWhatsAppError] = useState<string | null>(null);
  const [editingMetrics, setEditingMetrics] = useState(false);
  const [draftMetrics, setDraftMetrics] = useState<UserMetrics>(metrics);
  const [toast, setToast] = useState<string | null>(null);
  const [assigningDayIndex, setAssigningDayIndex] = useState<number | null>(null);
  const [selectedOverloadRoutine, setSelectedOverloadRoutine] = useState('all');

  useEffect(() => {
    localStorage.setItem(SPLIT_STORAGE_KEY, JSON.stringify(split));
  }, [split]);

  useEffect(() => {
    localStorage.setItem(LOGS_STORAGE_KEY, JSON.stringify(logs));
  }, [logs]);

  useEffect(() => {
    localStorage.setItem(METRICS_STORAGE_KEY, JSON.stringify(metrics));
  }, [metrics]);

  const fetchUserRoutines = () => {
    if (!user) return;
    setLoadingRoutines(true);
    apiRequest<{ routines: UserRoutineItem[] }>('/routines/mine')
      .then((data) => setUserRoutines(data.routines ?? []))
      .catch(() => setUserRoutines([]))
      .finally(() => setLoadingRoutines(false));
  };

  const fetchFavorites = () => {
    if (!user) {
      setFavoriteExercises([]);
      setFavoriteIds([]);
      return;
    }
    setLoadingFavorites(true);
    apiRequest<{ favoriteIds: string[]; favorites: ExerciseItem[] }>('/profile/favorites')
      .then((data) => {
        setFavoriteIds(data.favoriteIds ?? []);
        setFavoriteExercises(data.favorites ?? []);
      })
      .catch(() => {
        setFavoriteIds([]);
        setFavoriteExercises([]);
      })
      .finally(() => setLoadingFavorites(false));
  };

  const toggleFavoriteExercise = async (ex: ExerciseItem) => {
    if (!user) {
      openAuthModal();
      return;
    }
    const isFav = favoriteIds.includes(ex.id);
    try {
      if (isFav) {
        await apiRequest(`/profile/favorites/${encodeURIComponent(ex.id)}`, {
          method: 'DELETE',
        });
        setFavoriteIds((prev) => prev.filter((id) => id !== ex.id));
        setFavoriteExercises((prev) => prev.filter((item) => item.id !== ex.id));
        showToast(`"${ex.nombre}" eliminado de favoritos.`);
      } else {
        await apiRequest('/profile/favorites', {
          method: 'POST',
          body: JSON.stringify({ ejercicioId: ex.id }),
        });
        setFavoriteIds((prev) => [...prev, ex.id]);
        setFavoriteExercises((prev) => [ex, ...prev]);
        showToast(`"${ex.nombre}" guardado en favoritos.`);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error al actualizar favoritos.');
    }
  };

  const openWhatsAppShareModal = (routine: UserRoutineItem) => {
    setWhatsAppError(null);
    setWhatsAppRoutine(routine);
  };

  const openManualWhatsAppFallback = (routine: UserRoutineItem) => {
    const lines = [
      `🏋️ *Rutina: ${routine.nombre}*`,
      routine.dias && routine.dias.length > 0 ? `📅 Días: ${routine.dias.join(', ')}` : '',
      '',
      ...(routine.ejercicios ?? []).map(
        (ex, idx) =>
          `${idx + 1}. *${ex.nombre}* — ${ex.series} · ${ex.repeticiones} (Descanso: ${ex.tiempoDescanso})`,
      ),
    ].filter(Boolean);
    const url = `https://wa.me/?text=${encodeURIComponent(lines.join('\n'))}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const sendRoutineViaBaileys = async () => {
    if (!whatsAppRoutine) return;
    const digits = whatsAppPhone.replace(/\D/g, '');
    if (digits.length < 10) {
      setWhatsAppError('Ingresa un número válido de al menos 10 dígitos.');
      return;
    }

    setSendingWhatsApp(true);
    setWhatsAppError(null);
    localStorage.setItem('gymvett_wa_phone', whatsAppPhone.trim());

    try {
      const res = await apiRequest<{ message: string }>('/whatsapp/send-routine', {
        method: 'POST',
        body: JSON.stringify({
          routineId: whatsAppRoutine.id,
          phone: whatsAppPhone.trim(),
          routine: whatsAppRoutine,
        }),
      });
      showToast(res.message || `Rutina "${whatsAppRoutine.nombre}" enviada por WhatsApp.`);
      setWhatsAppRoutine(null);
    } catch (err) {
      setWhatsAppError(err instanceof Error ? err.message : 'No se pudo enviar el mensaje.');
    } finally {
      setSendingWhatsApp(false);
    }
  };

  useEffect(() => {
    if (!whatsAppRoutine) return;
    let active = true;

    const loadStatus = () => {
      apiRequest<typeof whatsAppStatus>('/whatsapp/status')
        .then((data) => {
          if (active) setWhatsAppStatus(data);
        })
        .catch(() => {
          // ignore
        });
    };

    loadStatus();
    const timer = setInterval(loadStatus, 3000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [whatsAppRoutine]);

  useEffect(() => {
    apiRequest<{ exercises: ExerciseItem[] }>('/catalog/exercises')
      .then((data) => setCatalogExercises(data.exercises ?? []))
      .catch(() => setCatalogExercises([]));
  }, []);

  useEffect(() => {
    if (!user) {
      setUserRoutines([]);
      setFavoriteIds([]);
      setFavoriteExercises([]);
      return;
    }
    fetchUserRoutines();
    fetchFavorites();
    apiRequest<{
      profile?: { peso_kg?: number; estatura_cm?: number } | null;
      progress?: { fecha: string; nombre_sesion: string }[];
    }>('/profile')
      .then((data) => {
        if (data.profile?.peso_kg || data.profile?.estatura_cm) {
          setMetrics((prev) => ({
            ...prev,
            pesoKg: Number(data.profile?.peso_kg ?? prev.pesoKg),
            alturaM: Number(((data.profile?.estatura_cm ?? prev.alturaM * 100) / 100).toFixed(2)),
          }));
        }
        if (data.progress && data.progress.length > 0) {
          setLogs(
            data.progress.map((p) => ({
              date: p.fecha,
              routineName: p.nombre_sesion,
            })),
          );
        }
      })
      .catch(() => {
        // fallback to local cache if offline
      });
  }, [user]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const today = new Date();
  const todayKey = toLocalDateKey(today);
  const todayDayName = DAY_NAMES[today.getDay()];
  const todayPlan = split.find((s) => s.dia === todayDayName);
  const imc = (metrics.pesoKg / (metrics.alturaM * metrics.alturaM || 1)).toFixed(1);

  // Gráfica de 7 días (sin tocar la lógica ni el diseño)
  const { chartPoints, currentStreak } = useMemo(() => {
    const trainedDates = new Set(logs.map((l) => l.date));
    const filteredLogs =
      selectedOverloadRoutine === 'all'
        ? logs
        : logs.filter((l) => {
            const target = ROUTINE_CATALOG.find((r) => r.id === selectedOverloadRoutine)?.nombre;
            return target ? l.routineName === target : true;
          });

    const points: {
      label: string;
      date: string;
      score: number;
      status: 'trained' | 'rest' | 'missed' | 'pending';
    }[] = [];

    let runningStreak = 0;
    for (let offset = 6; offset >= 0; offset--) {
      const d = new Date();
      d.setDate(today.getDate() - offset);
      const dateKey = toLocalDateKey(d);
      const dayName = DAY_NAMES[d.getDay()];
      const splitDay = split.find((s) => s.dia === dayName);
      const isRestDay = Boolean(splitDay?.es_descanso);
      const didTrain = trainedDates.has(dateKey);
      const isToday = offset === 0;

      let status: 'trained' | 'rest' | 'missed' | 'pending' = 'pending';
      if (didTrain) {
        runningStreak += 1;
        status = 'trained';
      } else if (isRestDay) {
        status = 'rest';
      } else if (!isToday) {
        runningStreak = 0;
        status = 'missed';
      } else {
        status = 'pending';
      }

      points.push({
        label: SHORT_DAYS[d.getDay()],
        date: dateKey,
        score: runningStreak,
        status,
      });
    }

    return {
      chartPoints: points,
      currentStreak: runningStreak,
    };
  }, [logs, split, selectedOverloadRoutine, today]);

  const registerTodayWorkout = async (routineName: string) => {
    if (!user) {
      openAuthModal(() => {
        void registerTodayWorkout(routineName);
      });
      return;
    }
    if (logs.some((l) => l.date === todayKey)) {
      showToast('El entrenamiento de hoy ya está registrado.');
      return;
    }
    const nextLog: WorkoutLog = {
      date: todayKey,
      routineName,
    };
    setLogs((prev) => [...prev, nextLog]);
    try {
      await apiRequest('/profile/progress', {
        method: 'POST',
        body: JSON.stringify({
          nombre_sesion: routineName,
          fecha: todayKey,
          ejercicios_completados: todayPlan?.ejerciciosCount ?? 5,
        }),
      });
      showToast(`¡Entreno "${routineName}" guardado en tu progreso!`);
    } catch {
      showToast(`¡Entreno "${routineName}" registrado localmente!`);
    }
  };

  const loadFamousSplit = (preset: FamousSplitPreset) => {
    setSplit(preset.dias);
    showToast(`¡"${preset.nombre}" cargado a tu semana!`);
  };

  const resetDefaultSplit = () => {
    setSplit(FAMOUS_SPLITS[0].dias);
    showToast('Split sugerido restaurado.');
  };

  const toggleDayRest = (dayIndex: number) => {
    setSplit((prev) =>
      prev.map((item, idx) => {
        if (idx !== dayIndex) return item;
        const nextRest = !item.es_descanso;
        const fallback = ROUTINE_CATALOG[idx % ROUTINE_CATALOG.length];
        return {
          ...item,
          es_descanso: nextRest,
          rutinaNombre: nextRest ? null : item.rutinaNombre ?? fallback.nombre,
          ejerciciosCount: nextRest ? 0 : item.ejerciciosCount || fallback.ejerciciosCount,
        };
      }),
    );
  };

  const assignRoutineToDay = (
    dayIndex: number,
    routineNombre: string | null,
    ejerciciosCount: number,
  ) => {
    setSplit((prev) =>
      prev.map((item, idx) =>
        idx === dayIndex
          ? {
              ...item,
              es_descanso: routineNombre === null,
              rutinaNombre: routineNombre,
              ejerciciosCount,
            }
          : item,
      ),
    );
    setAssigningDayIndex(null);
    showToast(
      routineNombre
        ? `Rutina "${routineNombre}" asignada al ${split[dayIndex].dia}`
        : `${split[dayIndex].dia} marcado como descanso`,
    );
  };

  const saveMetrics = async () => {
    if (!user) {
      openAuthModal(() => setEditingMetrics(true));
      return;
    }
    setMetrics({ ...draftMetrics, ultimaMedicion: 'Hoy' });
    setEditingMetrics(false);
    try {
      await apiRequest('/profile/metrics', {
        method: 'PUT',
        body: JSON.stringify({
          peso_kg: draftMetrics.pesoKg,
          estatura_cm: Math.round(draftMetrics.alturaM * 100),
        }),
      });
      showToast('Datos corporales guardados en Supabase.');
    } catch {
      showToast('Datos corporales actualizados localmente.');
    }
  };

  // Coordenadas SVG para la gráfica de 7 días (intacta)
  const maxScore = Math.max(4, ...chartPoints.map((p) => p.score));
  const svgW = 320;
  const svgH = 110;
  const padX = 18;
  const padY = 14;
  const coords = chartPoints.map((p, idx) => {
    const x = padX + (idx / (chartPoints.length - 1)) * (svgW - padX * 2);
    const y = svgH - padY - (p.score / maxScore) * (svgH - padY * 2);
    return { ...p, x, y };
  });
  const linePath = coords.map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x} ${c.y}`).join(' ');
  const areaPath = `${linePath} L ${coords[coords.length - 1].x} ${svgH - padY} L ${coords[0].x} ${svgH - padY} Z`;

  return (
    <div className="space-y-5 pb-10">
      {/* Encabezado */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-2xl font-extrabold text-white">Mi Progreso y Split</h2>
          <p className="text-xs text-zinc-400">
            Controla tus medidas, tu semana de entrenamiento y tu racha.
          </p>
        </div>
        <motion.button
          type="button"
          whileTap={{ scale: 0.94 }}
          onClick={resetDefaultSplit}
          className="flex items-center gap-1.5 rounded-full border border-zinc-800 bg-[#14161c] px-3.5 py-1.5 text-xs font-extrabold text-yellow-400 hover:border-yellow-400/50"
        >
          <RotateCw className="h-3.5 w-3.5" />
          Split sugerido
        </motion.button>
      </div>

      {/* Banner de invitado con el texto exacto solicitado */}
      {!user && (
        <div className="flex items-center justify-between rounded-2xl border border-yellow-400/30 bg-[#151513] px-4 py-3">
          <span className="flex items-center gap-2.5 text-xs font-semibold text-zinc-200">
            <Cloud className="h-4 w-4 text-yellow-400" />
            Inicia sesión para guardar tu progreso
          </span>
          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={() => openAuthModal()}
            className="rounded-xl bg-yellow-400 px-3.5 py-1.5 text-xs font-black text-black hover:bg-yellow-300"
          >
            Ingresar
          </motion.button>
        </div>
      )}

      {toast && (
        <div className="rounded-xl border border-yellow-400/40 bg-yellow-400/10 px-3.5 py-2 text-xs font-medium text-yellow-300">
          {toast}
        </div>
      )}

      {/* SECCIÓN 1: TUS DATOS CORPORALES */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-white">Tus Datos</h3>
          <button
            type="button"
            onClick={() => {
              if (!user) {
                openAuthModal(() => setEditingMetrics(true));
                return;
              }
              setDraftMetrics(metrics);
              setEditingMetrics(true);
            }}
            className="flex items-center gap-1 text-xs font-bold text-yellow-400 hover:text-yellow-300"
          >
            <Edit3 className="h-3.5 w-3.5" />
            Actualizar
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-zinc-800 bg-[#14161c] p-4">
            <p className="text-[11px] text-zinc-400">Edad</p>
            <p className="mt-1 text-xl font-black text-white">{metrics.edad} años</p>
          </div>

          <div className="rounded-2xl border border-zinc-800 bg-[#14161c] p-4">
            <p className="text-[11px] text-zinc-400">Peso</p>
            <p className="mt-1 text-xl font-black text-white">{metrics.pesoKg} kg</p>
            <p className="mt-1 text-[10px] text-zinc-500">
              Última medición: {metrics.ultimaMedicion}
            </p>
          </div>

          <div className="rounded-2xl border border-zinc-800 bg-[#14161c] p-4">
            <p className="text-[11px] text-zinc-400">Altura</p>
            <p className="mt-1 text-xl font-black text-white">{metrics.alturaM} m</p>
          </div>

          <div className="rounded-2xl border border-zinc-800 bg-[#14161c] p-4">
            <p className="text-[11px] text-zinc-400">Grasa Corporal</p>
            <p className="mt-1 text-xl font-black text-white">{metrics.grasaPct}%</p>
            <p className="mt-1 text-[10px] text-zinc-500">IMC {imc}</p>
          </div>
        </div>
      </div>

      {/* GRID CENTRAL: Gráfica (intacta) + Entrenamiento de Hoy & Split Semanal */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Columna izquierda: Gráfica de Progreso y Racha (SIN TOCAR) + Resumen */}
        <div className="space-y-4 lg:col-span-5">
          <div className="flex items-center justify-center rounded-2xl border border-zinc-800 bg-[#14161c] p-3.5 text-center">
            <div>
              <div className="text-lg font-black text-yellow-400">{currentStreak}</div>
              <div className="mt-0.5 flex items-center justify-center gap-1 text-[11px] text-zinc-400">
                <Flame className="h-3 w-3 text-yellow-400" />
                Días Racha
              </div>
            </div>
          </div>

          {/* Gráfica SVG intacta */}
          <div className="rounded-2xl border border-zinc-800 bg-[#14161c] p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="flex items-center gap-2 text-sm font-black text-white">
                <TrendingUp className="h-4 w-4 text-yellow-400" />
                Gráfica de Progreso y Racha
              </span>
              <span className="rounded-md border border-yellow-400/30 bg-yellow-400/15 px-2 py-0.5 text-[10px] font-extrabold text-yellow-400">
                Últimos 7 días
              </span>
            </div>

            <select
              value={selectedOverloadRoutine}
              onChange={(e) => setSelectedOverloadRoutine(e.target.value)}
              className="mb-3 w-full rounded-xl border border-zinc-800 bg-[#0b0c10] px-3 py-2 text-xs text-white outline-none focus:border-yellow-400"
            >
              <option value="all">Todas las Rutinas Combinadas</option>
              {ROUTINE_CATALOG.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.nombre}
                </option>
              ))}
            </select>

            <div className="rounded-xl border border-zinc-800/80 bg-[#0b0c10] p-2">
              <svg viewBox={`0 0 ${svgW} ${svgH}`} className="h-28 w-full overflow-visible">
                <defs>
                  <linearGradient id="progressFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#facc15" stopOpacity="0.35" />
                    <stop offset="100%" stopColor="#facc15" stopOpacity="0" />
                  </linearGradient>
                </defs>

                <path d={areaPath} fill="url(#progressFill)" />
                <path
                  d={linePath}
                  fill="none"
                  stroke="#facc15"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {coords.map((pt) => {
                  const dotColor =
                    pt.status === 'trained'
                      ? '#facc15'
                      : pt.status === 'missed'
                        ? '#ef4444'
                        : pt.status === 'rest'
                          ? '#71717a'
                          : '#3f3f46';

                  return (
                    <g key={pt.date}>
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r="4.5"
                        fill={dotColor}
                        stroke="#0b0c10"
                        strokeWidth="1.5"
                      />
                      <text
                        x={pt.x}
                        y={svgH - 1}
                        textAnchor="middle"
                        className="fill-zinc-500 text-[9px] font-semibold"
                      >
                        {pt.label}
                      </text>
                    </g>
                  );
                })}
              </svg>

              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800/80 pt-2 text-[10px] text-zinc-400">
                <span className="flex items-center gap-1">
                  <span className="inline-block h-2 w-2 rounded-full bg-yellow-400" /> Entrenado (+1)
                </span>
                <span className="flex items-center gap-1">
                  <span className="inline-block h-2 w-2 rounded-full bg-zinc-500" /> Descanso (protege)
                </span>
                <span className="flex items-center gap-1">
                  <span className="inline-block h-2 w-2 rounded-full bg-red-500" /> Falta (baja)
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Columna derecha: Plan de Hoy + Split Semanal compacto */}
        <div className="space-y-4 lg:col-span-7">
          {/* Tarjeta destacada de HOY */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-yellow-400/40 bg-gradient-to-r from-[#1c1a10] via-[#171612] to-[#14161c] p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-yellow-400 text-black">
                <Calendar className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[11px] font-bold tracking-wider text-yellow-400 uppercase">
                  Hoy · {todayDayName}
                </p>
                <h3 className="text-base font-extrabold text-white">
                  {todayPlan?.es_descanso
                    ? 'Día de Descanso Programado'
                    : todayPlan?.rutinaNombre ?? 'Sin rutina asignada'}
                </h3>
              </div>
            </div>

            {todayPlan && !todayPlan.es_descanso && todayPlan.rutinaNombre && (
              <div className="flex items-center gap-2">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  onClick={() => registerTodayWorkout(todayPlan.rutinaNombre!)}
                  className="flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-2 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Completar hoy
                </motion.button>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  onClick={() =>
                    showToast(`Iniciando "${todayPlan.rutinaNombre}" (${todayDayName}).`)
                  }
                  className="flex items-center gap-1.5 rounded-xl bg-yellow-400 px-3.5 py-2 text-xs font-black text-black hover:bg-yellow-300"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Iniciar
                </motion.button>
              </div>
            )}
          </div>

          {/* Presets rápidos de Split */}
          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
            {FAMOUS_SPLITS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => loadFamousSplit(preset)}
                className="flex shrink-0 items-center gap-1.5 rounded-full border border-zinc-800 bg-[#14161c] px-3 py-1.5 text-xs font-semibold text-zinc-200 hover:border-yellow-400/60 hover:text-yellow-400"
              >
                <Zap className="h-3.5 w-3.5 text-yellow-400" />
                {preset.nombre}
              </button>
            ))}
          </div>

          {/* Grid limpio de los 7 días */}
          <div className="grid gap-2.5 sm:grid-cols-2">
            {split.map((item, idx) => {
              const isToday = item.dia === todayDayName;
              const isRest = item.es_descanso;
              return (
                <div
                  key={item.dia}
                  className={`flex items-center justify-between rounded-2xl border p-3.5 ${
                    isToday
                      ? 'border-yellow-400/60 bg-[#18191e]'
                      : isRest
                        ? 'border-zinc-800/70 bg-[#111216] opacity-80'
                        : 'border-zinc-800 bg-[#14161c]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-extrabold text-white">{item.dia}</span>
                      {isToday && (
                        <span className="rounded bg-yellow-400 px-1.5 py-0.5 text-[9px] font-black text-black">
                          HOY
                        </span>
                      )}
                    </div>
                    <p className="mt-1 truncate text-xs text-zinc-400">
                      {isRest ? 'Descanso' : item.rutinaNombre ?? 'Libre'}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      title="Cambiar rutina"
                      onClick={() => setAssigningDayIndex(idx)}
                      className="rounded-lg border border-zinc-800 bg-[#0b0c10] p-1.5 text-zinc-400 hover:text-white"
                    >
                      <Repeat className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      title={isRest ? 'Activar entreno' : 'Marcar descanso'}
                      onClick={() => toggleDayRest(idx)}
                      className={`rounded-lg border p-1.5 ${
                        isRest
                          ? 'border-yellow-400/40 bg-yellow-400/15 text-yellow-400'
                          : 'border-zinc-800 bg-[#0b0c10] text-zinc-400 hover:text-white'
                      }`}
                    >
                      {isRest ? <Dumbbell className="h-3.5 w-3.5" /> : <Bed className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* SECCIÓN 3: TUS RUTINAS GUARDADAS */}
      <div className="space-y-3 rounded-2xl border border-zinc-800 bg-[#14161c] p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bookmark className="h-4 w-4 text-yellow-400" />
            <h3 className="text-sm font-extrabold text-white">Tus Rutinas</h3>
          </div>
          <button
            type="button"
            onClick={() => {
              if (!user) {
                openAuthModal();
                return;
              }
              setEditingRoutine(null);
              setCreatorInitialExercise(null);
              setCreatorOpen(true);
            }}
            className="flex items-center gap-1 rounded-xl border border-yellow-400/50 px-3 py-1.5 text-xs font-bold text-yellow-400 hover:bg-yellow-400 hover:text-black"
          >
            <Plus className="h-3.5 w-3.5" />
            Nueva rutina
          </button>
        </div>

        {/* Buscador de ejercicios + filtro desplegable de músculo + Botón Ver Favoritos */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[220px] flex-1">
            <div className="flex items-center rounded-xl border border-zinc-800 bg-[#0b0c10] focus-within:border-yellow-400">
              <Search className="ml-3.5 h-4 w-4 shrink-0 text-zinc-500" />
              <input
                type="search"
                value={exerciseSearch}
                onChange={(e) => setExerciseSearch(e.target.value)}
                placeholder={
                  selectedMuscleFilter === 'Todos'
                    ? 'Buscar ejercicios para añadir...'
                    : `Buscar en ${selectedMuscleFilter}...`
                }
                className="w-full bg-transparent py-2.5 pr-2 pl-2.5 text-xs text-white placeholder:text-zinc-500 outline-none"
              />
              <span className="h-5 w-px bg-zinc-800" />
              <button
                type="button"
                title="Filtrar por músculo"
                onClick={() => setMuscleMenuOpen((prev) => !prev)}
                className={`flex items-center gap-1 px-3 py-2.5 text-xs transition ${
                  selectedMuscleFilter !== 'Todos'
                    ? 'font-bold text-yellow-400'
                    : 'text-zinc-300 hover:text-white'
                }`}
              >
                {selectedMuscleFilter !== 'Todos' && (
                  <span className="hidden max-w-[85px] truncate text-[11px] sm:inline">
                    {selectedMuscleFilter}
                  </span>
                )}
                <ChevronDown
                  className={`h-4 w-4 transition-transform ${
                    muscleMenuOpen ? 'rotate-180 text-yellow-400' : ''
                  }`}
                />
              </button>
            </div>

            {muscleMenuOpen && (
              <div className="absolute right-0 left-0 z-30 mt-1.5 max-h-60 overflow-y-auto rounded-xl border border-zinc-800 bg-[#14161c] p-1.5 shadow-2xl">
                {[
                  'Todos',
                  ...Array.from(
                    new Set(
                      catalogExercises
                        .map((ex) => ex.musculo_principal ?? ex.musculo)
                        .filter(Boolean),
                    ),
                  ).sort((a, b) => a.localeCompare(b, 'es')),
                ].map((muscle) => (
                  <button
                    key={muscle}
                    type="button"
                    onClick={() => {
                      setSelectedMuscleFilter(muscle);
                      setMuscleMenuOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs transition ${
                      selectedMuscleFilter === muscle
                        ? 'bg-yellow-400/15 font-bold text-yellow-300'
                        : 'text-zinc-300 hover:bg-zinc-800 hover:text-white'
                    }`}
                  >
                    <span>{muscle}</span>
                    {selectedMuscleFilter === muscle && (
                      <span className="h-1.5 w-1.5 rounded-full bg-yellow-400" />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              if (!user) {
                openAuthModal();
                return;
              }
              const next = !showFavoritesPanel;
              setShowFavoritesPanel(next);
              if (next) fetchFavorites();
            }}
            className={`flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-bold transition ${
              showFavoritesPanel
                ? 'border-yellow-400 bg-yellow-400/15 text-yellow-300'
                : 'border-zinc-800 bg-[#0b0c10] text-white hover:border-yellow-400/60'
            }`}
          >
            <Star
              className={`h-4 w-4 ${
                showFavoritesPanel ? 'fill-yellow-400 text-yellow-400' : 'text-yellow-400'
              }`}
            />
            Ver Favoritos
          </button>
        </div>

        {(showFavoritesPanel ||
          exerciseSearch.trim().length > 0 ||
          selectedMuscleFilter !== 'Todos') && (
          <div className="space-y-2 rounded-xl border border-zinc-800 bg-[#0b0c10] p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-yellow-400">
                {showFavoritesPanel
                  ? 'Tus ejercicios favoritos (BD)'
                  : selectedMuscleFilter !== 'Todos'
                    ? `Ejercicios de ${selectedMuscleFilter}`
                    : 'Resultados del catálogo'}
              </span>
              <div className="flex items-center gap-2">
                {selectedMuscleFilter !== 'Todos' && (
                  <button
                    type="button"
                    onClick={() => setSelectedMuscleFilter('Todos')}
                    className="rounded-md border border-zinc-700 px-2 py-0.5 text-[10px] text-zinc-300 hover:border-yellow-400 hover:text-yellow-300"
                  >
                    Limpiar músculo
                  </button>
                )}
                {showFavoritesPanel && (
                  <button
                    type="button"
                    onClick={() => setShowFavoritesPanel(false)}
                    className="text-[11px] text-zinc-400 hover:text-white"
                  >
                    Ocultar
                  </button>
                )}
              </div>
            </div>

            {showFavoritesPanel && loadingFavorites ? (
              <p className="text-xs text-zinc-400">Cargando favoritos...</p>
            ) : (
              (() => {
                const baseList = showFavoritesPanel ? favoriteExercises : catalogExercises;
                const query = exerciseSearch.trim().toLowerCase();
                const items = baseList
                  .filter((ex) => {
                    const exMuscle = (ex.musculo_principal ?? ex.musculo ?? '').toLowerCase();
                    const matchesMuscle =
                      selectedMuscleFilter === 'Todos' ||
                      exMuscle === selectedMuscleFilter.toLowerCase();
                    const matchesQuery =
                      !query ||
                      ex.nombre.toLowerCase().includes(query) ||
                      exMuscle.includes(query);
                    return matchesMuscle && matchesQuery;
                  })
                  .slice(0, 12);

                if (items.length === 0) {
                  return (
                    <p className="text-xs text-zinc-400">
                      {showFavoritesPanel
                        ? 'Aún no tienes ejercicios favoritos guardados. Marca alguno con la estrella desde cualquier ejercicio.'
                        : 'No se encontraron ejercicios con ese nombre.'}
                    </p>
                  );
                }

                return (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {items.map((ex) => {
                      const isFav = favoriteIds.includes(ex.id);
                      return (
                        <div
                          key={ex.id}
                          className="flex items-center justify-between gap-2 rounded-lg border border-zinc-800 bg-[#14161c] px-3 py-2"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-white">{ex.nombre}</p>
                            <p className="text-[10px] text-zinc-400">{ex.musculo}</p>
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5">
                            <button
                              type="button"
                              title={isFav ? 'Quitar de favoritos' : 'Guardar en favoritos'}
                              onClick={() => toggleFavoriteExercise(ex)}
                              className="rounded-lg border border-zinc-700 p-1.5 text-zinc-300 hover:border-yellow-400"
                            >
                              <Star
                                className={`h-3.5 w-3.5 ${
                                  isFav ? 'fill-yellow-400 text-yellow-400' : 'text-zinc-400'
                                }`}
                              />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (!user) {
                                  openAuthModal();
                                  return;
                                }
                                setEditingRoutine(null);
                                setCreatorInitialExercise(ex);
                                setCreatorOpen(true);
                              }}
                              className="rounded-lg bg-yellow-400 px-2.5 py-1 text-[11px] font-black text-black hover:bg-yellow-300"
                            >
                              + Rutina
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })()
            )}
          </div>
        )}

        {!user ? (
          <p className="text-xs text-zinc-400">
            Inicia sesión para ver y administrar tus rutinas personalizadas guardadas en tu cuenta.
          </p>
        ) : loadingRoutines ? (
          <p className="text-xs text-zinc-400">Cargando tus rutinas...</p>
        ) : userRoutines.length === 0 ? (
          <p className="text-xs text-zinc-400">
            Aún no has guardado rutinas personales. Explora las rutinas oficiales o ejercicios para guardar la primera.
          </p>
        ) : (
          <div className="space-y-2.5">
            {userRoutines.map((r) => (
              <div
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-[#0b0c10] p-3.5"
              >
                <div className="min-w-0">
                  <h4 className="text-sm font-bold text-white">{r.nombre}</h4>
                  <p className="text-[11px] text-zinc-400">
                    {(r.ejercicios ?? []).length} ejercicios · {(r.dias ?? []).join(', ')}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setCreatorInitialExercise(null);
                      setEditingRoutine(r);
                      setCreatorOpen(true);
                    }}
                    className="flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-[#14161c] px-3 py-1.5 text-xs font-bold text-zinc-200 hover:border-yellow-400 hover:text-yellow-300"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Editar
                  </button>
                  <button
                    type="button"
                    title="Enviar rutina por WhatsApp"
                    onClick={() => openWhatsAppShareModal(r)}
                    className="flex items-center justify-center rounded-lg border border-zinc-700 bg-[#14161c] p-1.5 text-zinc-200 hover:border-emerald-400 hover:text-emerald-400"
                  >
                    <MessageCircle className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => showToast(`Iniciando "${r.nombre}".`)}
                    className="rounded-lg bg-yellow-400 px-3.5 py-1.5 text-xs font-black text-black hover:bg-yellow-300"
                  >
                    Iniciar
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal para asignar rutina a un día */}
      {assigningDayIndex !== null && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-4 sm:items-center">
          <div className="w-full max-w-sm rounded-2xl border border-zinc-800 bg-[#14161c] p-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-black uppercase text-white">
                Asignar a {split[assigningDayIndex].dia}
              </h3>
              <button
                type="button"
                onClick={() => setAssigningDayIndex(null)}
                className="rounded-full p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2">
              {ROUTINE_CATALOG.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() =>
                    assignRoutineToDay(assigningDayIndex, r.nombre, r.ejerciciosCount)
                  }
                  className="flex w-full items-center justify-between rounded-xl border border-zinc-800 bg-[#0b0c10] px-3.5 py-2.5 text-left text-xs font-bold text-white hover:border-yellow-400"
                >
                  <span>{r.nombre}</span>
                  <span className="text-zinc-400">{r.ejerciciosCount} ej.</span>
                </button>
              ))}
              <button
                type="button"
                onClick={() => assignRoutineToDay(assigningDayIndex, null, 0)}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 py-2.5 text-xs font-bold text-zinc-300 hover:border-yellow-400"
              >
                <Bed className="h-3.5 w-3.5" />
                Marcar como Descanso
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal para actualizar datos corporales */}
      {editingMetrics && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-sm space-y-3 rounded-2xl border border-zinc-800 bg-[#14161c] p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black uppercase text-white">Actualizar tus datos</h3>
              <button
                type="button"
                onClick={() => setEditingMetrics(false)}
                className="rounded-full p-1 text-zinc-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1 text-xs text-zinc-400">
                Edad (años)
                <input
                  type="number"
                  value={draftMetrics.edad}
                  onChange={(e) =>
                    setDraftMetrics({ ...draftMetrics, edad: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-zinc-800 bg-[#0b0c10] px-3 py-2 text-sm text-white"
                />
              </label>
              <label className="space-y-1 text-xs text-zinc-400">
                Peso (kg)
                <input
                  type="number"
                  step="0.1"
                  value={draftMetrics.pesoKg}
                  onChange={(e) =>
                    setDraftMetrics({ ...draftMetrics, pesoKg: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-zinc-800 bg-[#0b0c10] px-3 py-2 text-sm text-white"
                />
              </label>
              <label className="space-y-1 text-xs text-zinc-400">
                Altura (m)
                <input
                  type="number"
                  step="0.01"
                  value={draftMetrics.alturaM}
                  onChange={(e) =>
                    setDraftMetrics({ ...draftMetrics, alturaM: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-zinc-800 bg-[#0b0c10] px-3 py-2 text-sm text-white"
                />
              </label>
              <label className="space-y-1 text-xs text-zinc-400">
                Grasa (%)
                <input
                  type="number"
                  step="0.1"
                  value={draftMetrics.grasaPct}
                  onChange={(e) =>
                    setDraftMetrics({ ...draftMetrics, grasaPct: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-zinc-800 bg-[#0b0c10] px-3 py-2 text-sm text-white"
                />
              </label>
            </div>

            <button
              type="button"
              onClick={saveMetrics}
              className="w-full rounded-xl bg-yellow-400 py-2.5 text-xs font-black text-black hover:bg-yellow-300"
            >
              Guardar medidas
            </button>
          </div>
        </div>
      )}

      {whatsAppRoutine && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-4 sm:items-center">
          <div className="w-full max-w-sm space-y-4 rounded-2xl border border-zinc-800 bg-[#14161c] p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MessageCircle className="h-4 w-4 text-emerald-400" />
                <h3 className="text-sm font-black uppercase text-white">
                  Enviar por WhatsApp
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setWhatsAppRoutine(null)}
                className="rounded-full p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-xs text-zinc-400">
              Rutina: <span className="font-bold text-white">{whatsAppRoutine.nombre}</span>
            </p>

            {/* Estado de Baileys (WhatsApp del Gym) */}
            <div className="rounded-xl border border-zinc-800 bg-[#0b0c10] p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-zinc-400">WhatsApp del Gym:</span>
                <span
                  className={`font-bold ${
                    whatsAppStatus.status === 'connected'
                      ? 'text-emerald-400'
                      : 'text-yellow-400'
                  }`}
                >
                  {whatsAppStatus.status === 'connected'
                    ? `Conectado (${whatsAppStatus.connectedPhone ?? 'OK'})`
                    : whatsAppStatus.status === 'qr'
                      ? 'Escanea el QR'
                      : 'Conectando...'}
                </span>
              </div>

              {whatsAppStatus.status !== 'connected' && whatsAppStatus.qrDataUrl && (
                <div className="mt-3 flex flex-col items-center gap-2 text-center">
                  <img
                    src={whatsAppStatus.qrDataUrl}
                    alt="QR WhatsApp Gym"
                    className="h-44 w-44 rounded-xl bg-white p-2"
                  />
                  <p className="text-[11px] text-zinc-400">
                    Escanea este QR desde el WhatsApp del gym en{' '}
                    <span className="text-zinc-200">Dispositivos vinculados</span>.
                  </p>
                </div>
              )}

              {whatsAppStatus.lastError && (
                <p className="mt-2 text-[11px] text-red-400">{whatsAppStatus.lastError}</p>
              )}
            </div>

            <label className="block space-y-1 text-xs text-zinc-400">
              Tu número de WhatsApp (10 dígitos o con lada)
              <input
                type="tel"
                value={whatsAppPhone}
                onChange={(e) => setWhatsAppPhone(e.target.value)}
                placeholder="Ej. 4491234567"
                className="w-full rounded-xl border border-zinc-800 bg-[#0b0c10] px-3 py-2.5 text-sm text-white outline-none focus:border-emerald-400"
              />
            </label>

            {whatsAppError && <p className="text-xs text-red-400">{whatsAppError}</p>}

            <div className="space-y-2">
              <button
                type="button"
                disabled={sendingWhatsApp || whatsAppStatus.status !== 'connected'}
                onClick={sendRoutineViaBaileys}
                className="w-full rounded-xl bg-emerald-400 py-2.5 text-xs font-black text-black hover:bg-emerald-300 disabled:opacity-50"
              >
                {sendingWhatsApp ? 'ENVIANDO...' : 'ENVIAR DESDE EL GYM'}
              </button>

              <button
                type="button"
                onClick={() => openManualWhatsAppFallback(whatsAppRoutine)}
                className="w-full rounded-xl border border-zinc-800 bg-[#0b0c10] py-2 text-[11px] font-bold text-zinc-300 hover:border-zinc-600"
              >
                O abrir manualmente en WhatsApp
              </button>
            </div>
          </div>
        </div>
      )}

      <RoutineCreatorModal
        isOpen={creatorOpen}
        initialExercise={creatorInitialExercise}
        editingRoutine={editingRoutine}
        onClose={() => {
          setCreatorOpen(false);
          setEditingRoutine(null);
          setCreatorInitialExercise(null);
        }}
        onCreated={(name) => {
          fetchUserRoutines();
          showToast(
            editingRoutine
              ? `Rutina "${name}" actualizada en la base de datos.`
              : `Rutina "${name}" guardada en Tus Rutinas.`,
          );
          setEditingRoutine(null);
          setCreatorInitialExercise(null);
        }}
      />
    </div>
  );
}
