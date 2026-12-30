import { FormEvent, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Dumbbell, Plus, Search, Star, Trash2, X } from 'lucide-react';
import { apiRequest } from '../api/client';
import { ExerciseItem } from '../types/workout';

export interface RoutineExerciseDraft {
  ejercicioId: string;
  nombre: string;
  series: string;
  repeticiones: string;
  tiempoDescanso: string;
}

export interface EditableRoutine {
  id: string;
  nombre: string;
  descripcion?: string;
  dias?: string[];
  ejercicios?: RoutineExerciseDraft[];
}

interface RoutineCreatorModalProps {
  isOpen: boolean;
  initialExercise?: ExerciseItem | null;
  editingRoutine?: EditableRoutine | null;
  onClose: () => void;
  onCreated: (routineName: string) => void;
}

const WEEK_DAYS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

export function RoutineCreatorModal({
  isOpen,
  initialExercise,
  editingRoutine,
  onClose,
  onCreated,
}: RoutineCreatorModalProps) {
  const [nombre, setNombre] = useState('Mi Nueva Rutina');
  const [descripcion, setDescripcion] = useState('Rutina personalizada enfocada en hipertrofia');
  const [dias, setDias] = useState<string[]>(['Lunes', 'Miércoles', 'Viernes']);
  const [ejercicios, setEjercicios] = useState<RoutineExerciseDraft[]>([]);
  const [catalog, setCatalog] = useState<ExerciseItem[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [selectedMuscle, setSelectedMuscle] = useState<string>('Todos');
  const [muscleMenuOpen, setMuscleMenuOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setOnlyFavorites(false);
    setSelectedMuscle('Todos');
    setMuscleMenuOpen(false);
    if (editingRoutine) {
      setNombre(editingRoutine.nombre);
      setDescripcion(editingRoutine.descripcion ?? 'Rutina personalizada');
      setDias(
        editingRoutine.dias && editingRoutine.dias.length > 0
          ? editingRoutine.dias
          : ['Lunes', 'Miércoles', 'Viernes'],
      );
      setEjercicios(
        Array.isArray(editingRoutine.ejercicios) ? editingRoutine.ejercicios : [],
      );
    } else if (initialExercise) {
      setNombre(`Rutina de ${initialExercise.musculo_principal ?? initialExercise.musculo}`);
      setDescripcion('Rutina personalizada enfocada en hipertrofia');
      setDias(['Lunes', 'Miércoles', 'Viernes']);
      setEjercicios([
        {
          ejercicioId: initialExercise.id,
          nombre: initialExercise.nombre,
          series: initialExercise.series ?? '4 series',
          repeticiones: initialExercise.repeticiones ?? '10-12 reps',
          tiempoDescanso: initialExercise.tiempo_descanso ?? '90 seg',
        },
      ]);
    } else {
      setNombre('Mi Nueva Rutina');
      setDescripcion('Rutina personalizada enfocada en hipertrofia');
      setDias(['Lunes', 'Miércoles', 'Viernes']);
      setEjercicios([]);
    }

    apiRequest<{ exercises: ExerciseItem[] }>('/catalog/exercises')
      .then((data) => setCatalog(data.exercises ?? []))
      .catch(() => setCatalog([]));

    apiRequest<{ favoriteIds: string[] }>('/profile/favorites')
      .then((data) => setFavoriteIds(data.favoriteIds ?? []))
      .catch(() => setFavoriteIds([]));
  }, [isOpen, initialExercise, editingRoutine]);

  const toggleDay = (day: string) => {
    setDias((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day],
    );
  };

  const addExerciseToDraft = (ex: ExerciseItem) => {
    if (ejercicios.some((e) => e.ejercicioId === ex.id)) return;
    setEjercicios((prev) => [
      ...prev,
      {
        ejercicioId: ex.id,
        nombre: ex.nombre,
        series: ex.series ?? '4 series',
        repeticiones: ex.repeticiones ?? '10-12 reps',
        tiempoDescanso: ex.tiempo_descanso ?? '90 seg',
      },
    ]);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (ejercicios.length === 0) {
      setError('Agrega al menos un ejercicio a tu rutina.');
      return;
    }
    if (dias.length === 0) {
      setError('Selecciona al menos un día de la semana.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const endpoint = editingRoutine
        ? `/routines/mine/${encodeURIComponent(editingRoutine.id)}`
        : '/routines/mine';
      const method = editingRoutine ? 'PUT' : 'POST';

      await apiRequest(endpoint, {
        method,
        body: JSON.stringify({
          nombre: nombre.trim(),
          descripcion: descripcion.trim(),
          dias,
          ejercicios,
        }),
      });
      onCreated(nombre.trim());
      onClose();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const filteredCatalog = catalog
    .filter((ex) => {
      const exMuscle = (ex.musculo_principal ?? ex.musculo ?? '').toLowerCase();
      const matchesMuscle =
        selectedMuscle === 'Todos' || exMuscle === selectedMuscle.toLowerCase();
      const matchesSearch =
        ex.nombre.toLowerCase().includes(search.toLowerCase()) ||
        exMuscle.includes(search.toLowerCase());
      return (
        !ejercicios.some((added) => added.ejercicioId === ex.id) &&
        (!onlyFavorites || favoriteIds.includes(ex.id)) &&
        matchesMuscle &&
        matchesSearch
      );
    })
    .slice(0, 10);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-zinc-800 bg-[#111216] p-5 shadow-2xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Dumbbell className="h-5 w-5 text-yellow-400" />
                <h2 className="text-base font-black text-white">Crear Mi Rutina</h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-full p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <input
                  type="text"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  placeholder="Nombre de la rutina"
                  required
                  className="w-full rounded-xl border border-zinc-800 bg-[#181920] px-3.5 py-2.5 text-sm font-bold text-white outline-none focus:border-yellow-400"
                />
                <input
                  type="text"
                  value={descripcion}
                  onChange={(e) => setDescripcion(e.target.value)}
                  placeholder="Descripción breve"
                  className="w-full rounded-xl border border-zinc-800 bg-[#181920] px-3.5 py-2 text-xs text-zinc-300 outline-none focus:border-yellow-400"
                />
              </div>

              <div>
                <p className="mb-1.5 text-[11px] font-bold text-zinc-400 uppercase">
                  Días de entrenamiento
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {WEEK_DAYS.map((day) => {
                    const active = dias.includes(day);
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => toggleDay(day)}
                        className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                          active
                            ? 'bg-yellow-400 text-black'
                            : 'border border-zinc-800 bg-[#181920] text-zinc-400'
                        }`}
                      >
                        {day.slice(0, 3)}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Ejercicios agregados */}
              <div className="space-y-2">
                <p className="text-[11px] font-bold text-zinc-400 uppercase">
                  Ejercicios en la rutina ({ejercicios.length})
                </p>
                {ejercicios.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-zinc-800 p-3 text-center text-xs text-zinc-500">
                    Busca y añade ejercicios abajo.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {ejercicios.map((item, idx) => (
                      <div
                        key={item.ejercicioId}
                        className="rounded-xl border border-zinc-800 bg-[#181920] p-3"
                      >
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-white">
                            {idx + 1}. {item.nombre}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setEjercicios((prev) =>
                                prev.filter((_, i) => i !== idx),
                              )
                            }
                            className="text-red-400 hover:text-red-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          <input
                            type="text"
                            value={item.series}
                            onChange={(e) =>
                              setEjercicios((prev) =>
                                prev.map((el, i) =>
                                  i === idx ? { ...el, series: e.target.value } : el,
                                ),
                              )
                            }
                            className="rounded-lg border border-zinc-700 bg-[#0d0e12] px-2 py-1 text-[11px] text-white"
                          />
                          <input
                            type="text"
                            value={item.repeticiones}
                            onChange={(e) =>
                              setEjercicios((prev) =>
                                prev.map((el, i) =>
                                  i === idx ? { ...el, repeticiones: e.target.value } : el,
                                ),
                              )
                            }
                            className="rounded-lg border border-zinc-700 bg-[#0d0e12] px-2 py-1 text-[11px] text-white"
                          />
                          <input
                            type="text"
                            value={item.tiempoDescanso}
                            onChange={(e) =>
                              setEjercicios((prev) =>
                                prev.map((el, i) =>
                                  i === idx ? { ...el, tiempoDescanso: e.target.value } : el,
                                ),
                              )
                            }
                            className="rounded-lg border border-zinc-700 bg-[#0d0e12] px-2 py-1 text-[11px] text-white"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Buscador para añadir ejercicios del catálogo + Filtro músculo + Ver Favoritos */}
              <div className="space-y-2 rounded-2xl border border-zinc-800 bg-[#15161c] p-3">
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <div className="flex items-center rounded-xl border border-zinc-800 bg-[#0d0e12] focus-within:border-yellow-400">
                      <Search className="ml-3 h-3.5 w-3.5 shrink-0 text-zinc-500" />
                      <input
                        type="search"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder={
                          selectedMuscle === 'Todos'
                            ? 'Buscar ejercicios para añadir...'
                            : `Buscar en ${selectedMuscle}...`
                        }
                        className="w-full bg-transparent py-2 pr-2 pl-2 text-xs text-white outline-none"
                      />
                      <span className="h-4 w-px bg-zinc-800" />
                      <button
                        type="button"
                        title="Filtrar por músculo"
                        onClick={() => setMuscleMenuOpen((prev) => !prev)}
                        className={`flex items-center gap-1 px-2.5 py-2 text-xs transition ${
                          selectedMuscle !== 'Todos'
                            ? 'font-bold text-yellow-400'
                            : 'text-zinc-300 hover:text-white'
                        }`}
                      >
                        {selectedMuscle !== 'Todos' && (
                          <span className="hidden max-w-[70px] truncate text-[10px] sm:inline">
                            {selectedMuscle}
                          </span>
                        )}
                        <ChevronDown
                          className={`h-3.5 w-3.5 transition-transform ${
                            muscleMenuOpen ? 'rotate-180 text-yellow-400' : ''
                          }`}
                        />
                      </button>
                    </div>

                    {muscleMenuOpen && (
                      <div className="absolute right-0 left-0 z-30 mt-1 max-h-48 overflow-y-auto rounded-xl border border-zinc-800 bg-[#111216] p-1 shadow-2xl">
                        {[
                          'Todos',
                          ...Array.from(
                            new Set(
                              catalog
                                .map((ex) => ex.musculo_principal ?? ex.musculo)
                                .filter(Boolean),
                            ),
                          ).sort((a, b) => a.localeCompare(b, 'es')),
                        ].map((muscle) => (
                          <button
                            key={muscle}
                            type="button"
                            onClick={() => {
                              setSelectedMuscle(muscle);
                              setMuscleMenuOpen(false);
                            }}
                            className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition ${
                              selectedMuscle === muscle
                                ? 'bg-yellow-400/15 font-bold text-yellow-300'
                                : 'text-zinc-300 hover:bg-zinc-800 hover:text-white'
                            }`}
                          >
                            <span>{muscle}</span>
                            {selectedMuscle === muscle && (
                              <span className="h-1.5 w-1.5 rounded-full bg-yellow-400" />
                            )}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setOnlyFavorites((prev) => !prev)}
                    className={`flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                      onlyFavorites
                        ? 'border-yellow-400 bg-yellow-400/15 text-yellow-300'
                        : 'border-zinc-800 bg-[#0d0e12] text-zinc-200 hover:border-yellow-400/60'
                    }`}
                  >
                    <Star
                      className={`h-3.5 w-3.5 ${
                        onlyFavorites ? 'fill-yellow-400 text-yellow-400' : 'text-yellow-400'
                      }`}
                    />
                    Ver Favoritos
                  </button>
                </div>
                <div className="max-h-36 space-y-1 overflow-y-auto">
                  {filteredCatalog.length === 0 ? (
                    <p className="px-2 py-2 text-center text-[11px] text-zinc-500">
                      {onlyFavorites
                        ? 'No tienes ejercicios favoritos que coincidan.'
                        : 'No hay ejercicios que coincidan con tu búsqueda.'}
                    </p>
                  ) : (
                    filteredCatalog.map((ex) => (
                      <button
                        key={ex.id}
                        type="button"
                        onClick={() => addExerciseToDraft(ex)}
                        className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs text-zinc-300 hover:bg-zinc-800 hover:text-white"
                      >
                        <span className="truncate">
                          {ex.nombre}{' '}
                          <span className="text-[10px] text-yellow-400">({ex.musculo})</span>
                        </span>
                        <Plus className="h-3.5 w-3.5 shrink-0 text-yellow-400" />
                      </button>
                    ))
                  )}
                </div>
              </div>

              {error && <p className="text-xs font-medium text-red-400">{error}</p>}

              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-xl bg-yellow-400 py-3 text-xs font-black tracking-wide text-black hover:bg-yellow-300 disabled:opacity-50"
              >
                {saving
                  ? 'GUARDANDO EN BASE DE DATOS...'
                  : editingRoutine
                    ? 'ACTUALIZAR MI RUTINA'
                    : 'GUARDAR MI RUTINA'}
              </button>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
