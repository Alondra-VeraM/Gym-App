import { useEffect, useState } from 'react';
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

export function HomeAnatomyModule() {
  const { user, openAuthModal } = useAuth();
  const [selectedMuscle, setSelectedMuscle] = useState<MuscleGroup | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [showOtherMuscles, setShowOtherMuscles] = useState(false);
  const [showRoutinesMenu, setShowRoutinesMenu] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [exerciseFilter, setExerciseFilter] = useState('');
  const [routines, setRoutines] = useState<OfficialRoutine[]>([]);
  const [exercises, setExercises] = useState<ExerciseItem[]>([]);
  const [loadingRoutines, setLoadingRoutines] = useState(false);
  const [loadingExercises, setLoadingExercises] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const activeMuscleFilter = selectedCategory ?? selectedMuscle;
  const isCatalogView = activeMuscleFilter !== null || searchQuery.trim().length > 0;

  // Cargar rutinas oficiales únicamente cuando el usuario entra al Menú de Rutinas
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

  // Cargar ejercicios reales desde Supabase cuando se selecciona un músculo o se busca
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
      openAuthModal(() => handleAddExercise(exercise));
      return;
    }
    setFeedback(`"${exercise.nombre}" listo para añadir a tu rutina.`);
    setTimeout(() => setFeedback(null), 3000);
  };

  const handleBackToAnatomy = () => {
    setSelectedMuscle(null);
    setSelectedCategory(null);
    setSearchQuery('');
    setExerciseFilter('');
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

  // VISTA 1: MENÚ DE RUTINAS OFICIALES (al pulsar "Ir al menú de rutinas →")
  if (showRoutinesMenu) {
    return (
      <div className="space-y-4 pb-10">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleBackToAnatomy}
              aria-label="Volver al inicio"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-zinc-800 bg-[#14161c] text-zinc-200 hover:border-yellow-400 hover:text-yellow-400"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div>
              <h1 className="text-lg font-extrabold text-white">Rutinas Prediseñadas Oficiales</h1>
              <p className="text-xs text-zinc-400">Acceso libre · Inicia o guarda en tu cuenta</p>
            </div>
          </div>
        </div>

        {feedback && (
          <div className="rounded-xl border border-yellow-400/40 bg-yellow-400/10 px-3.5 py-2 text-xs text-yellow-300">
            {feedback}
          </div>
        )}

        <div className="space-y-3">
          {loadingRoutines ? (
            <p className="text-sm text-zinc-400">Cargando rutinas...</p>
          ) : (
            routines.map((routine) => (
              <div
                key={routine.id}
                className="flex items-center justify-between rounded-2xl border border-zinc-800 bg-[#14161c] p-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-white">{routine.nombre}</h3>
                    <span className="rounded-md bg-yellow-400/15 px-2 py-0.5 text-[10px] font-bold text-yellow-400">
                      {routine.etiqueta}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-zinc-400">
                    {routine.ejerciciosCount} ejercicios · {routine.musculos.join(', ')}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleSaveRoutine(routine)}
                    className="rounded-xl border border-zinc-700 p-2 text-zinc-300 hover:border-yellow-400 hover:text-yellow-400"
                    title="Guardar rutina (requiere sesión)"
                  >
                    <Bookmark className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setFeedback(`Iniciando "${routine.nombre}" (modo vista previa).`)
                    }
                    className="flex items-center gap-1 rounded-xl bg-yellow-400 px-3 py-2 text-xs font-bold text-black hover:bg-yellow-300"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    Iniciar
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  // VISTA 2: CATÁLOGO DE EJERCICIOS POR MÚSCULO O BÚSQUEDA
  if (isCatalogView) {
    return (
      <div className="space-y-4 pb-10">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleBackToAnatomy}
            aria-label="Volver al modelo 3D"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-zinc-800 bg-[#14161c] text-zinc-200 hover:border-yellow-400 hover:text-yellow-400"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h1 className="text-lg font-extrabold text-white">
              {activeMuscleFilter
                ? `Ejercicios: ${activeMuscleFilter}`
                : 'Resultados de búsqueda'}
            </h1>
            <p className="text-xs text-zinc-400">
              {loadingExercises
                ? 'Cargando ejercicios...'
                : `${exercises.length} ${exercises.length === 1 ? 'ejercicio disponible' : 'ejercicios disponibles'}`}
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

        {feedback && (
          <div className="rounded-xl border border-yellow-400/40 bg-yellow-400/10 px-3.5 py-2 text-xs text-yellow-300">
            {feedback}
          </div>
        )}

        <div className="space-y-3">
          {!loadingExercises && exercises.length === 0 ? (
            <div className="rounded-2xl border border-zinc-800 bg-[#14161c] p-5 text-center text-sm text-zinc-400">
              No se encontraron ejercicios para esta selección.
            </div>
          ) : (
            exercises.map((ex) => (
              <div
                key={ex.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-[#14161c] p-4"
              >
                <div className="flex min-w-0 items-start gap-3.5">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-zinc-800 bg-[#1c1e26]">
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
                    <div className="pt-1">
                      <span className="inline-flex items-center gap-1 rounded-lg border border-zinc-700/80 bg-[#1c1e26] px-2 py-0.5 text-[10px] font-extrabold tracking-wide text-zinc-200 uppercase">
                        <Settings className="h-2.5 w-2.5 text-zinc-400" />
                        {formatEquipmentBadge(ex)}
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleAddExercise(ex)}
                  className="flex shrink-0 items-center gap-1 rounded-xl bg-yellow-400 px-3 py-2 text-xs font-black text-black hover:bg-yellow-300"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Añadir
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  // VISTA PRINCIPAL: Buscador + Chips (con "Otro") + Muñeco 3D + Banner Rutinas
  return (
    <div className="space-y-4 pb-8">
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
              <button
                key={chip}
                type="button"
                onClick={() => handlePrimaryChipClick(chip)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  isActive
                    ? 'bg-yellow-400 text-black'
                    : 'border border-zinc-800 bg-[#14161c] text-zinc-300 hover:border-zinc-700 hover:text-white'
                }`}
              >
                {chip}
              </button>
            );
          })}
        </div>

        {/* Fila expandible al pulsar "Otro" */}
        {showOtherMuscles && (
          <div className="flex flex-wrap gap-2 rounded-2xl border border-zinc-800/80 bg-[#121318] p-2.5">
            {EXTRA_MUSCLE_CHIPS.map((muscle) => (
              <button
                key={muscle}
                type="button"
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
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Modelo 3D */}
      <AnatomyViewer3D
        selectedMuscle={selectedMuscle}
        onSelectMuscle={(muscle) => {
          setSelectedCategory(null);
          setSelectedMuscle(muscle);
        }}
      />

      {/* Banner inferior hacia el Menú de Rutinas (sin mostrar la lista de Rutinas Oficiales aquí) */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-yellow-500/30 bg-gradient-to-r from-[#1c1a10] via-[#171612] to-[#14161c] p-4 sm:flex-row sm:items-center">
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

        <button
          type="button"
          onClick={() => setShowRoutinesMenu(true)}
          className="flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-yellow-400 px-4 py-2.5 text-xs font-black text-black transition hover:bg-yellow-300"
        >
          Ir al menú de rutinas
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
