import { useEffect, useMemo, useState } from 'react';
import {
  Bed,
  CheckCircle2,
  Cloud,
  Dumbbell,
  Flame,
  Play,
  Repeat,
  RotateCw,
  TrendingUp,
  X,
  Zap,
} from 'lucide-react';
import { useAuth } from '../auth/AuthContext';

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
  date: string; // YYYY-MM-DD
  routineName: string;
  volumeKg: number;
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
  {
    id: 'split-gluteo-pierna-4d',
    nombre: 'Glúteo & Pierna Focus (4 Días)',
    dias: [
      { dia: 'Lunes', rutinaNombre: 'Glúteo & Isquios', ejerciciosCount: 5, es_descanso: false },
      { dia: 'Martes', rutinaNombre: 'Torso Completo', ejerciciosCount: 6, es_descanso: false },
      { dia: 'Miércoles', rutinaNombre: null, ejerciciosCount: 0, es_descanso: true },
      { dia: 'Jueves', rutinaNombre: 'Pierna', ejerciciosCount: 5, es_descanso: false },
      { dia: 'Viernes', rutinaNombre: 'Brazo & Hombro', ejerciciosCount: 5, es_descanso: false },
      { dia: 'Sábado', rutinaNombre: null, ejerciciosCount: 0, es_descanso: true },
      { dia: 'Domingo', rutinaNombre: null, ejerciciosCount: 0, es_descanso: true },
    ],
  },
];

const SPLIT_STORAGE_KEY = 'workout_guest_weekly_split_v2';
const LOGS_STORAGE_KEY = 'workout_progress_logs_v2';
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
      // ignore storage errors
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
      // ignore storage errors
    }
    return [];
  });

  const [toast, setToast] = useState<string | null>(null);
  const [assigningDayIndex, setAssigningDayIndex] = useState<number | null>(null);
  const [selectedOverloadRoutine, setSelectedOverloadRoutine] = useState('all');

  useEffect(() => {
    localStorage.setItem(SPLIT_STORAGE_KEY, JSON.stringify(split));
  }, [split]);

  useEffect(() => {
    localStorage.setItem(LOGS_STORAGE_KEY, JSON.stringify(logs));
  }, [logs]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const today = new Date();
  const todayKey = toLocalDateKey(today);
  const todayDayName = DAY_NAMES[today.getDay()];

  // Calcula la serie de los últimos 7 días: sube al entrenar, se mantiene en descanso y baja si falta
  const { chartPoints, currentStreak, totalSessions, avgVolumeKg } = useMemo(() => {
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
        // Día de descanso programado: protege la racha sin bajarla
        status = 'rest';
      } else if (!isToday) {
        // Faltó un día de entreno pasado: pierde racha y baja la gráfica
        runningStreak = Math.max(0, runningStreak - 2);
        if (runningStreak > 0) runningStreak = 0;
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

    const totalVol = filteredLogs.reduce((acc, item) => acc + item.volumeKg, 0);
    return {
      chartPoints: points,
      currentStreak: runningStreak,
      totalSessions: filteredLogs.length,
      avgVolumeKg: filteredLogs.length > 0 ? Math.round(totalVol / filteredLogs.length) : 0,
    };
  }, [logs, split, selectedOverloadRoutine, today]);

  const registerTodayWorkout = (routineName: string) => {
    if (logs.some((l) => l.date === todayKey)) {
      showToast('El entrenamiento de hoy ya está registrado.');
      return;
    }
    const nextLog: WorkoutLog = {
      date: todayKey,
      routineName,
      volumeKg: 3200 + Math.round(Math.random() * 1400),
    };
    setLogs((prev) => [...prev, nextLog]);
    showToast(`¡Entreno "${routineName}" registrado! Tu racha subió.`);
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
        showToast(
          nextRest
            ? `${item.dia} marcado como descanso`
            : `${item.dia} listo para entrenar`,
        );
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

  // Coordenadas SVG para la gráfica de 7 días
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
    <div className="space-y-4 pb-10">
      {/* Encabezado Split Semanal */}
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-extrabold text-white">Split Semanal</h2>
        <button
          type="button"
          onClick={resetDefaultSplit}
          className="flex items-center gap-1.5 text-xs font-extrabold text-yellow-400 hover:text-yellow-300"
        >
          <RotateCw className="h-3.5 w-3.5" />
          Sugerido
        </button>
      </div>

      {/* Banner Exclusivo para Invitados */}
      {!user && (
        <div className="flex items-center justify-between rounded-xl border border-zinc-800 bg-[#161616] px-3.5 py-2.5">
          <span className="flex items-center gap-2 text-xs text-zinc-400">
            <Cloud className="h-4 w-4 text-yellow-400" />
            Sincronizar en la nube
          </span>
          <button
            type="button"
            onClick={() => openAuthModal()}
            className="rounded-lg border border-yellow-400/50 px-2.5 py-1 text-[11px] font-bold text-yellow-400 hover:bg-yellow-400 hover:text-black"
          >
            Ingresar
          </button>
        </div>
      )}

      {/* Banner de Estadísticas Principales */}
      <div className="grid grid-cols-3 gap-2 rounded-2xl border border-zinc-800 bg-[#14161c] p-3 text-center">
        <div>
          <div className="text-lg font-black text-yellow-400">{currentStreak}</div>
          <div className="mt-0.5 flex items-center justify-center gap-1 text-[11px] text-zinc-400">
            <Flame className="h-3 w-3 text-yellow-400" />
            Días Racha
          </div>
        </div>
        <div className="border-x border-zinc-800">
          <div className="text-lg font-black text-white">{totalSessions}</div>
          <div className="mt-0.5 text-[11px] text-zinc-400">Sesiones</div>
        </div>
        <div>
          <div className="text-lg font-black text-white">{avgVolumeKg} kg</div>
          <div className="mt-0.5 text-[11px] text-zinc-400">Promedio / Sesión</div>
        </div>
      </div>

      {/* Selector Rápido de Splits Famosos */}
      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        {FAMOUS_SPLITS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => loadFamousSplit(preset)}
            className="flex shrink-0 items-center gap-1.5 rounded-full border border-zinc-800 bg-[#14161c] px-3 py-1.5 text-xs font-semibold text-zinc-200 transition hover:border-yellow-400/60 hover:text-yellow-400"
          >
            <Zap className="h-3.5 w-3.5 text-yellow-400" />
            {preset.nombre}
          </button>
        ))}
      </div>

      {toast && (
        <div className="rounded-xl border border-yellow-400/40 bg-yellow-400/10 px-3 py-2 text-xs font-medium text-yellow-300">
          {toast}
        </div>
      )}

      {/* Lista de los 7 Días del Split Semanal */}
      <div className="space-y-2.5">
        {split.map((item, index) => {
          const isToday = item.dia === todayDayName;
          const isRest = item.es_descanso;
          const hasRoutine = Boolean(item.rutinaNombre) && !isRest;
          const completedToday = isToday && logs.some((l) => l.date === todayKey);

          return (
            <div
              key={item.dia}
              className={`flex items-center justify-between rounded-2xl border p-3.5 transition ${
                isToday
                  ? 'border-yellow-400/60 bg-[#18191e]'
                  : isRest
                    ? 'border-zinc-800/70 bg-[#111216] opacity-80'
                    : 'border-zinc-800 bg-[#14161c]'
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-extrabold text-white">{item.dia}</span>
                  {isToday ? (
                    <span className="rounded-md bg-yellow-400 px-1.5 py-0.5 text-[10px] font-black text-black">
                      HOY
                    </span>
                  ) : isRest ? (
                    <span className="rounded-md bg-zinc-800 px-1.5 py-0.5 text-[10px] font-bold text-zinc-400">
                      DESCANSO
                    </span>
                  ) : hasRoutine ? (
                    <span className="rounded-md border border-yellow-400/25 bg-yellow-400/10 px-1.5 py-0.5 text-[10px] font-bold text-yellow-400">
                      ENTRENO
                    </span>
                  ) : (
                    <span className="rounded-md bg-zinc-900 px-1.5 py-0.5 text-[10px] font-bold text-zinc-500">
                      LIBRE
                    </span>
                  )}
                </div>

                <div className="text-xs">
                  {isRest ? (
                    <span className="flex items-center gap-1.5 font-semibold text-zinc-500">
                      <Bed className="h-3.5 w-3.5" />
                      Descanso
                    </span>
                  ) : hasRoutine ? (
                    <span className="flex items-center gap-1.5 font-bold text-white">
                      <Dumbbell className="h-3.5 w-3.5 text-yellow-400" />
                      {item.rutinaNombre}
                      <span className="font-semibold text-zinc-500">
                        ({item.ejerciciosCount} ej.)
                      </span>
                    </span>
                  ) : (
                    <span className="text-zinc-500">Sin rutina asignada</span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  title="Cambiar Rutina"
                  onClick={() => setAssigningDayIndex(index)}
                  className="rounded-xl border border-zinc-800 bg-[#0b0c10] p-2 text-zinc-400 hover:border-zinc-600 hover:text-white"
                >
                  <Repeat className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  title={isRest ? 'Activar Entreno' : 'Marcar Descanso'}
                  onClick={() => toggleDayRest(index)}
                  className={`rounded-xl border p-2 transition ${
                    isRest
                      ? 'border-yellow-400/40 bg-yellow-400/15 text-yellow-400'
                      : 'border-zinc-800 bg-[#0b0c10] text-zinc-400 hover:text-white'
                  }`}
                >
                  {isRest ? <Dumbbell className="h-3.5 w-3.5" /> : <Bed className="h-3.5 w-3.5" />}
                </button>
                {hasRoutine && isToday && (
                  <button
                    type="button"
                    title="Completar entrenamiento de hoy"
                    onClick={() => registerTodayWorkout(item.rutinaNombre!)}
                    className={`rounded-xl border p-2 transition ${
                      completedToday
                        ? 'border-emerald-500/40 bg-emerald-500/20 text-emerald-400'
                        : 'border-zinc-700 bg-[#0b0c10] text-zinc-300 hover:border-emerald-400 hover:text-emerald-400'
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  </button>
                )}
                {hasRoutine && (
                  <button
                    type="button"
                    title="Iniciar Rutina"
                    onClick={() =>
                      showToast(`Iniciando "${item.rutinaNombre}" (${item.dia}).`)
                    }
                    className="rounded-xl bg-yellow-400 p-2 text-black hover:bg-yellow-300"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Sección 2: Gráfica de Progreso & Sobrecarga Progresiva */}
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

        {/* Gráfica SVG */}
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
                  <circle cx={pt.x} cy={pt.y} r="4.5" fill={dotColor} stroke="#0b0c10" strokeWidth="1.5" />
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
    </div>
  );
}
