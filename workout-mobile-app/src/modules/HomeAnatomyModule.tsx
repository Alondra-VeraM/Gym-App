import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  ClipboardList,
  Dumbbell,
  Play,
  Plus,
  Search,
  Settings,
  X,
} from 'lucide-react';
import { AnatomyViewer3D } from '../components/AnatomyViewer3D';
import { RoutineCreatorModal } from '../components/RoutineCreatorModal';
import { ExerciseDetailModule } from './ExerciseDetailModule';
import { apiRequest } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { ExerciseItem, MuscleGroup, OfficialRoutine } from '../types/workout';

type PrimaryChip =
  | 'Todas'
  | 'Pecho'
  | 'Espalda'
  | 'Dorsales'
  | 'Trapecio'
  | 'Hombros'
  | 'Bíceps'
  | 'Tríceps'
  | 'Abdomen'
  | 'Piernas'
  | 'Otro';

const PRIMARY_CHIPS: PrimaryChip[] = [
  'Todas',
  'Pecho',
  'Espalda',
  'Dorsales',
  'Trapecio',
  'Hombros',
  'Bíceps',
  'Tríceps',
  'Abdomen',
  'Piernas',
  'Otro',
];

const EXTRA_MUSCLE_CHIPS: MuscleGroup[] = [
  'Glúteos',
  'Cuádriceps',
  'Femorales',
  'Pantorrillas',
  'Antebrazos',
  'Aductores',
  'Abductores',
];

function formatEquipmentBadge(ex: ExerciseItem): string {
  if (ex.maquina_nombre) return ex.maquina_nombre.toUpperCase();
  if (ex.tipo_equipo === 'peso_libre') return 'PESO LIBRE';
  return 'PESO CORPORAL';
}

const SCREEN_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function HomeAnatomyModule() {
  const { user, openAuthModal } = useAuth();
  const [selectedMuscle, setSelectedMuscle] = useState<MuscleGroup | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [showOtherMuscles, setShowOtherMuscles] = useState(false);
  const [showRoutinesMenu, setShowRoutinesMenu] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [exerciseFilter, setExerciseFilter] = useState('');
  const [equipmentFilter, setEquipmentFilter] = useState<'all' | 'maquina' | 'peso_libre' | 'sin_maquina'>('all');
  const [routines, setRoutines] = useState<OfficialRoutine[]>([]);
  const [exercises, setExercises] = useState<ExerciseItem[]>([]);
  const [loadingRoutines, setLoadingRoutines] = useState(false);
  const [loadingExercises, setLoadingExercises] = useState(false);
  const [selectedExercise, setSelectedExercise] = useState<ExerciseItem | null>(null);
  const [creatorOpen, setCreatorOpen] = useState(false);
  const [creatorExercise, setCreatorExercise] = useState<ExerciseItem | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const activeMuscleFilter = selectedCategory ?? selectedMuscle;
  const isCatalogView = activeMuscleFilter !== null || searchQuery.trim().length > 0;
  const activeViewKey = selectedExercise
    ? 'detail'
    : showRoutinesMenu
      ? 'routines'
      : isCatalogView
        ? 'catalog'
        : 'home';

  useEffect(() => {
    if (!showRoutinesMenu) return;
    let active = true;
    setLoadingRoutines(true);
    apiRequest<{ routines: OfficialRoutine[] }>('/routines/official')
      .then((data) => {
        if (active) setRoutines(data.routines ?? []);
      })
      .catch(() => {
        if (active) setRoutines([]);
      })
      .finally(() => {
        if (active) setLoadingRoutines(false);
      });
    return () => {
      active = false;
    };
  }, [showRoutinesMenu]);

  useEffect(() => {
    if (!isCatalogView) return;
    let active = true;
    setLoadingExercises(true);

    const params = new URLSearchParams();
    if (activeMuscleFilter) params.set('muscle', activeMuscleFilter);
    const activeSearch = activeMuscleFilter ? exerciseFilter.trim() : searchQuery.trim();
    if (activeSearch) params.set('search', activeSearch);

    apiRequest<{ exercises: ExerciseItem[] }>(`/catalog/exercises?${params.toString()}`)
      .then((data) => {
        if (active) setExercises(data.exercises ?? []);
      })
      .catch(() => {
        if (active) setExercises([]);
      })
      .finally(() => {
        if (active) setLoadingExercises(false);
      });

    return () => {
      active = false;
    };
  }, [isCatalogView, activeMuscleFilter, exerciseFilter, searchQuery]);

  const handleSaveRoutine = async (routine: OfficialRoutine) => {
    if (!user) {
      openAuthModal(() => {
        void handleSaveRoutine(routine);
      });
      return;
    }

    try {
      await apiRequest('/routines/mine', {
        method: 'POST',
        body: JSON.stringify({
          nombre: routine.nombre,
          descripcion: routine.descripcion,
          dias: ['Lunes', 'Miércoles', 'Viernes'],
          ejercicios: routine.ejercicios,
        }),
      });
      setFeedback(`Rutina "${routine.nombre}" guardada en Mis Rutinas.`);
      setTimeout(() => setFeedback(null), 3000);
    } catch (err) {
      setFeedback((err as Error).message);
    }
  };

  const handleAddExercise = (exercise: ExerciseItem) => {
    if (!user) {
      openAuthModal(() => {
        setCreatorExercise(exercise);
        setCreatorOpen(true);
      });
      return;
    }
    setCreatorExercise(exercise);
    setCreatorOpen(true);
  };

  const handleBackToAnatomy = () => {
    setSelectedExercise(null);
    setSelectedMuscle(null);
    setSelectedCategory(null);
    setSearchQuery('');
    setExerciseFilter('');
    setEquipmentFilter('all');
    setShowRoutinesMenu(false);
  };

  const handlePrimaryChipClick = (chip: PrimaryChip) => {
    if (chip === 'Todas') {
      setSelectedMuscle(null);
      setSelectedCategory(null);
      setShowOtherMuscles(false);
      return;
    }
    if (chip === 'Otro') {
      setShowOtherMuscles((prev) => !prev);
      return;
    }
    if (chip === 'Piernas') {
      setSelectedMuscle('Cuádriceps');
      setSelectedCategory('Piernas');
      return;
    }
    setSelectedCategory(null);
    setSelectedMuscle(chip);
  };

  return (
    <>
    <AnimatePresence mode="wait">
      {activeViewKey === 'detail' && selectedExercise && (
        <ExerciseDetailModule
          key={`detail-${selectedExercise.id}`}
          exercise={selectedExercise}
          onBack={() => setSelectedExercise(null)}
          onAddToRoutine={handleAddExercise}
        />
      )}

      {activeViewKey === 'routines' && (
        <motion.div
          key="routines"
          initial={{ opacity: 0, x: 36 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -24 }}
          transition={{ duration: 0.26, ease: SCREEN_EASE }}
          className="space-y-4 pb-10"
        >
          <div className="flex items-center gap-3">
            <motion.button
              type="button"
              whileTap={{ scale: 0.9 }}
              onClick={handleBackToAnatomy}
              aria-label="Volver al inicio"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-zinc-800 bg-[#14161c] text-zinc-200 hover:border-yellow-400 hover:text-yellow-400"
            >
              <ArrowLeft className="h-4 w-4" />
            </motion.button>
            <div>
              <h1 className="text-lg font-extrabold text-white">Rutinas Prediseñadas Oficiales</h1>
              <p className="text-xs text-zinc-400">
                {loadingRoutines
                  ? 'Cargando rutinas...'
                  : `${routines.length} rutinas disponibles · Acceso libre`}
              </p>
            </div>
          </div>

          {/* Botón superior "+ Crear mi rutina" (abre login si es invitado) */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            onClick={() => {
              if (!user) {
                openAuthModal(() => {
                  setCreatorExercise(null);
                  setCreatorOpen(true);
                });
                return;
              }
              setCreatorExercise(null);
              setCreatorOpen(true);
            }}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-yellow-400/80 bg-[#0b0c10] py-3.5 text-sm font-extrabold text-yellow-400 transition hover:bg-yellow-400/10"
          >
            <Plus className="h-4 w-4" />
            Crear mi rutina
          </motion.button>

          {feedback && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-xl border border-yellow-400/40 bg-yellow-400/10 px-3.5 py-2 text-xs text-yellow-300"
            >
              {feedback}
            </motion.div>
          )}

          <div className="space-y-3">
            {loadingRoutines ? (
              <p className="text-sm text-zinc-400">Cargando rutinas...</p>
            ) : (
              routines.map((routine, idx) => (
                <motion.div
                  key={routine.id}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.24, delay: idx * 0.05, ease: SCREEN_EASE }}
                  whileHover={{ y: -2 }}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-[#14161c] p-4 transition-colors hover:border-zinc-700"
                >
                  <div className="flex min-w-0 items-start gap-3.5">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-zinc-800 bg-[#1c1e26] shadow-[0_0_16px_rgba(250,204,21,0.12)]">
                      <Dumbbell className="h-5 w-5 text-yellow-400" />
                    </div>

                    <div className="min-w-0 space-y-1">
                      <h3 className="text-base font-extrabold text-white">{routine.nombre}</h3>
                      <p className="text-xs text-zinc-300">
                        {routine.nombre}:{' '}
                        <span className="font-bold text-yellow-400">
                          {routine.musculos.join(', ')}
                        </span>
                      </p>
                      <p className="text-[11px] text-zinc-400">
                        {routine.ejerciciosCount} ejercicios disponibles
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        <span className="rounded-lg border border-yellow-400/60 bg-yellow-400/10 px-2 py-0.5 text-[10px] font-extrabold tracking-wide text-yellow-400 uppercase">
                          OFICIAL
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-lg border border-zinc-700/80 bg-[#1c1e26] px-2 py-0.5 text-[10px] font-extrabold tracking-wide text-zinc-200 uppercase">
                          <Settings className="h-2.5 w-2.5 text-zinc-400" />
                          {routine.etiqueta}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.9 }}
                      onClick={() => void handleSaveRoutine(routine)}
                      className="rounded-xl border border-zinc-700 p-2 text-zinc-300 hover:border-yellow-400 hover:text-yellow-400"
                      title="Guardar rutina (requiere sesión)"
                    >
                      <Bookmark className="h-4 w-4" />
                    </motion.button>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.94 }}
                      onClick={() =>
                        setFeedback(`Iniciando "${routine.nombre}" (modo vista previa).`)
                      }
                      className="flex items-center gap-1 rounded-xl bg-yellow-400 px-3 py-2 text-xs font-black text-black hover:bg-yellow-300"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      Iniciar
                    </motion.button>
                  </div>
                </motion.div>
              ))
            )}
          </div>
        </motion.div>
      )}

      {activeViewKey === 'catalog' && (() => {
        const filteredExercises =
          equipmentFilter === 'all'
            ? exercises
            : exercises.filter((ex) => ex.tipo_equipo === equipmentFilter);

        const equipmentOptions: {
          key: 'all' | 'maquina' | 'peso_libre' | 'sin_maquina';
          label: string;
        }[] = [
          { key: 'all', label: 'Todos' },
          { key: 'maquina', label: 'En máquina' },
          { key: 'peso_libre', label: 'Peso libre' },
          { key: 'sin_maquina', label: 'Sin máquina' },
        ];

        return (
        <motion.div
          key="catalog"
          initial={{ opacity: 0, x: 36 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -24 }}
          transition={{ duration: 0.26, ease: SCREEN_EASE }}
          className="space-y-4 pb-10"
        >
          <div className="flex items-center gap-3">
            <motion.button
              type="button"
              whileTap={{ scale: 0.9 }}
              onClick={handleBackToAnatomy}
              aria-label="Volver al modelo 3D"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-zinc-800 bg-[#14161c] text-zinc-200 hover:border-yellow-400 hover:text-yellow-400"
            >
              <ArrowLeft className="h-4 w-4" />
            </motion.button>
            <div>
              <h1 className="text-lg font-extrabold text-white">
                {activeMuscleFilter
                  ? `Ejercicios: ${activeMuscleFilter}`
                  : 'Resultados de búsqueda'}
              </h1>
              <p className="text-xs text-zinc-400">
                {loadingExercises
                  ? 'Cargando ejercicios...'
                  : `${filteredExercises.length} ${filteredExercises.length === 1 ? 'ejercicio disponible' : 'ejercicios disponibles'}`}
              </p>
            </div>
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              type="search"
              value={activeMuscleFilter ? exerciseFilter : searchQuery}
              onChange={(e) =>
                activeMuscleFilter
                  ? setExerciseFilter(e.target.value)
                  : setSearchQuery(e.target.value)
              }
              placeholder="Filtrar por nombre..."
              className="w-full rounded-2xl border border-zinc-800 bg-[#14161c] py-2.5 pr-9 pl-10 text-sm text-white placeholder-zinc-500 outline-none focus:border-yellow-400"
            />
            {(activeMuscleFilter ? exerciseFilter : searchQuery) && (
              <button
                type="button"
                onClick={() =>
                  activeMuscleFilter ? setExerciseFilter('') : setSearchQuery('')
                }
                className="absolute top-1/2 right-3 -translate-y-1/2 rounded-full p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Filtros por tipo_equipo de la tabla ejercicios */}
          <div className="no-scrollbar flex flex-wrap gap-2">
            {equipmentOptions.map((opt) => (
              <motion.button
                key={opt.key}
                type="button"
                whileTap={{ scale: 0.93 }}
                onClick={() => setEquipmentFilter(opt.key)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  equipmentFilter === opt.key
                    ? 'bg-yellow-400 text-black'
                    : 'border border-zinc-800 bg-[#14161c] text-zinc-300 hover:border-zinc-700 hover:text-white'
                }`}
              >
                {opt.label}
              </motion.button>
            ))}
          </div>

          {feedback && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-xl border border-yellow-400/40 bg-yellow-400/10 px-3.5 py-2 text-xs text-yellow-300"
            >
              {feedback}
            </motion.div>
          )}

          <div className="space-y-3">
            {!loadingExercises && filteredExercises.length === 0 ? (
              <div className="rounded-2xl border border-zinc-800 bg-[#14161c] p-5 text-center text-sm text-zinc-400">
                No se encontraron ejercicios para esta selección.
              </div>
            ) : (
              filteredExercises.map((ex, idx) => (
                <motion.div
                  key={ex.id}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.24,
                    delay: Math.min(idx * 0.035, 0.3),
                    ease: SCREEN_EASE,
                  }}
                  whileHover={{ y: -2 }}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-[#14161c] p-4 transition-colors hover:border-zinc-700"
                >
                  <div className="flex min-w-0 items-start gap-3.5">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-zinc-800 bg-[#1c1e26] shadow-[0_0_16px_rgba(250,204,21,0.12)]">
                      <Dumbbell className="h-5 w-5 text-yellow-400" />
                    </div>

                    <div className="min-w-0 space-y-1">
                      <h3 className="text-sm font-extrabold text-white">{ex.nombre}</h3>
                      <p className="text-xs text-zinc-300">
                        Principal:{' '}
                        <span className="font-bold text-yellow-400">
                          {ex.musculo_principal ?? ex.musculo}
                        </span>
                      </p>
                      {ex.musculos_secundarios && ex.musculos_secundarios.length > 0 && (
                        <p className="text-[11px] text-zinc-400">
                          Secundarios: {ex.musculos_secundarios.join(', ')}
                        </p>
                      )}
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        {idx === 0 && (
                          <span className="rounded-lg border border-yellow-400/60 bg-yellow-400/10 px-2 py-0.5 text-[10px] font-extrabold tracking-wide text-yellow-400 uppercase">
                            TOP
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 rounded-lg border border-zinc-700/80 bg-[#1c1e26] px-2 py-0.5 text-[10px] font-extrabold tracking-wide text-zinc-200 uppercase">
                          {ex.tipo_equipo === 'maquina' ? (
                            <Settings className="h-2.5 w-2.5 text-zinc-400" />
                          ) : (
                            <Dumbbell className="h-2.5 w-2.5 text-zinc-400" />
                          )}
                          {formatEquipmentBadge(ex)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.93 }}
                      onClick={() => setSelectedExercise(ex)}
                      className="flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-[#181a22] px-3 py-2 text-xs font-bold text-zinc-200 transition hover:border-zinc-500 hover:text-white"
                    >
                      <Play className="h-3.5 w-3.5" />
                      Visualizar
                    </motion.button>

                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.93 }}
                      onClick={() => handleAddExercise(ex)}
                      className="flex items-center gap-1 rounded-xl bg-yellow-400 px-3 py-2 text-xs font-black text-black shadow-[0_0_16px_rgba(250,204,21,0.2)] hover:bg-yellow-300"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Añadir
                    </motion.button>
                  </div>
                </motion.div>
              ))
            )}
          </div>
        </motion.div>
        );
      })()}

      {activeViewKey === 'home' && (
        <motion.div
          key="home"
          initial={{ opacity: 0, x: -24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -36 }}
          transition={{ duration: 0.24, ease: SCREEN_EASE }}
          className="space-y-4 pb-8"
        >
          <div className="space-y-1">
            <h1 className="text-2xl font-extrabold tracking-tight text-white">
              ¿Cómo deseas entrenar hoy?
            </h1>
            <p className="text-xs leading-relaxed text-zinc-400">
              Toca un músculo en el modelo 3D o usa el buscador si tienes alguna duda de un músculo o ejercicio.
            </p>
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar ejercicios, músculos o rutinas..."
              aria-label="Buscar ejercicios, músculos o rutinas"
              className="w-full rounded-2xl border border-zinc-800 bg-[#14161c] py-3 pr-9 pl-11 text-sm text-white placeholder-zinc-500 transition outline-none focus:border-yellow-400"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Limpiar búsqueda"
                className="absolute top-1/2 right-3 -translate-y-1/2 rounded-full p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Fila principal de músculos (arriba del muñeco 3D) */}
          <div className="space-y-2">
            <div className="no-scrollbar flex flex-wrap gap-2">
              {PRIMARY_CHIPS.map((chip) => {
                const isActive =
                  (chip === 'Todas' && selectedMuscle === null && !showOtherMuscles) ||
                  (chip === 'Otro' && showOtherMuscles) ||
                  (chip === 'Piernas' && selectedCategory === 'Piernas') ||
                  selectedMuscle === chip;

                return (
                  <motion.button
                    key={chip}
                    type="button"
                    whileTap={{ scale: 0.93 }}
                    onClick={() => handlePrimaryChipClick(chip)}
                    className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      isActive
                        ? 'bg-yellow-400 text-black'
                        : 'border border-zinc-800 bg-[#14161c] text-zinc-300 hover:border-zinc-700 hover:text-white'
                    }`}
                  >
                    {chip}
                  </motion.button>
                );
              })}
            </div>

            {/* Despliegue animado al pulsar "Otro" */}
            <AnimatePresence>
              {showOtherMuscles && (
                <motion.div
                  initial={{ opacity: 0, height: 0, y: -6 }}
                  animate={{ opacity: 1, height: 'auto', y: 0 }}
                  exit={{ opacity: 0, height: 0, y: -6 }}
                  transition={{ duration: 0.22, ease: SCREEN_EASE }}
                  className="overflow-hidden"
                >
                  <div className="flex flex-wrap gap-2 rounded-2xl border border-zinc-800/80 bg-[#121318] p-2.5">
                    {EXTRA_MUSCLE_CHIPS.map((muscle, idx) => (
                      <motion.button
                        key={muscle}
                        type="button"
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: idx * 0.025 }}
                        whileTap={{ scale: 0.93 }}
                        onClick={() => {
                          setSelectedCategory(null);
                          setSelectedMuscle(muscle);
                        }}
                        className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                          selectedMuscle === muscle
                            ? 'bg-yellow-400 text-black'
                            : 'border border-zinc-800 bg-[#181a22] text-zinc-300 hover:border-yellow-400/50 hover:text-yellow-400'
                        }`}
                      >
                        {muscle}
                      </motion.button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <AnatomyViewer3D
            selectedMuscle={selectedMuscle}
            onSelectMuscle={(muscle) => {
              setSelectedCategory(null);
              setSelectedMuscle(muscle);
            }}
          />

          <motion.div
            whileHover={{ y: -2 }}
            className="flex flex-col justify-between gap-3 rounded-2xl border border-yellow-500/30 bg-gradient-to-r from-[#1c1a10] via-[#171612] to-[#14161c] p-4 sm:flex-row sm:items-center"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-yellow-500/30 bg-yellow-400/10 text-yellow-400">
                <ClipboardList className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-extrabold text-white">
                  ¿Buscas una rutina estructurada?
                </h2>
                <p className="mt-0.5 text-xs text-zinc-400">
                  Explora el Menú de Rutinas Prediseñadas Oficiales · Rutinas creadas por expertos (Hipertrofia, Fuerza, Tren Superior/Inferior...)
                </p>
              </div>
            </div>

            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={() => setShowRoutinesMenu(true)}
              className="flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-yellow-400 px-4 py-2.5 text-xs font-black text-black transition hover:bg-yellow-300"
            >
              Ir al menú de rutinas
              <ArrowRight className="h-3.5 w-3.5" />
            </motion.button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>

    <RoutineCreatorModal
      isOpen={creatorOpen}
      initialExercise={creatorExercise}
      onClose={() => setCreatorOpen(false)}
      onCreated={(name) => {
        setFeedback(`Rutina "${name}" guardada en tu cuenta.`);
        setTimeout(() => setFeedback(null), 3500);
      }}
    />
  </>
  );
}
