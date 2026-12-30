import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Dumbbell,
  Film,
  Plus,
  Repeat,
  Star,
  Timer,
} from 'lucide-react';
import { ExerciseItem } from '../types/workout';
import { useAuth } from '../auth/AuthContext';
import { apiRequest } from '../api/client';

interface ExerciseDetailModuleProps {
  exercise: ExerciseItem;
  onBack: () => void;
  onAddToRoutine: (exercise: ExerciseItem) => void;
}

const SCREEN_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function ExerciseDetailModule({
  exercise,
  onBack,
  onAddToRoutine,
}: ExerciseDetailModuleProps) {
  const { user, openAuthModal } = useAuth();
  const [cameraAngle, setCameraAngle] = useState<'frontal' | 'lateral'>('frontal');
  const [isFavorite, setIsFavorite] = useState(false);
  const [savingFavorite, setSavingFavorite] = useState(false);
  const [isLearned, setIsLearned] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      setIsFavorite(false);
      return;
    }
    apiRequest<{ favoriteIds: string[] }>('/profile/favorites')
      .then((data) => setIsFavorite((data.favoriteIds ?? []).includes(exercise.id)))
      .catch(() => setIsFavorite(false));
  }, [user, exercise.id]);

  const equipmentLabel =
    exercise.maquina_nombre ??
    (exercise.tipo_equipo === 'peso_libre' ? 'Peso libre' : 'Sin máquina');

  const goodPractices =
    exercise.buenas_practicas && exercise.buenas_practicas.length > 0
      ? exercise.buenas_practicas
      : ['Mantén una postura estable y controla el recorrido en todo momento.'];

  const badPractices =
    exercise.malas_practicas && exercise.malas_practicas.length > 0
      ? exercise.malas_practicas
      : ['Evita usar impulso excesivo o comprometer la técnica por cargar más peso.'];

  const handleToggleFavorite = async () => {
    if (!user) {
      openAuthModal();
      return;
    }
    if (savingFavorite) return;
    const next = !isFavorite;
    setSavingFavorite(true);
    try {
      if (next) {
        await apiRequest('/profile/favorites', {
          method: 'POST',
          body: JSON.stringify({ ejercicioId: exercise.id }),
        });
      } else {
        await apiRequest(`/profile/favorites/${encodeURIComponent(exercise.id)}`, {
          method: 'DELETE',
        });
      }
      setIsFavorite(next);
      setToast(next ? 'Guardado en favoritos.' : 'Eliminado de favoritos.');
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'No se pudo actualizar favoritos.');
    } finally {
      setSavingFavorite(false);
      setTimeout(() => setToast(null), 2500);
    }
  };

  return (
    <motion.div
      key={`detail-${exercise.id}`}
      initial={{ opacity: 0, x: 36 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 24 }}
      transition={{ duration: 0.26, ease: SCREEN_EASE }}
      className="space-y-4 pb-10"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800/80 pb-4">
        <div className="flex items-center gap-3">
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={onBack}
            className="flex items-center gap-1.5 rounded-full border border-zinc-800 bg-[#14161c] px-3.5 py-1.5 text-xs font-bold text-zinc-200 hover:border-yellow-400 hover:text-yellow-400"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Volver
          </motion.button>
          <div>
            <h1 className="text-xl font-extrabold text-white">{exercise.nombre}</h1>
            <p className="text-xs text-zinc-400">
              Guía técnica, ejecución y errores comunes
            </p>
          </div>
        </div>

        <div className="text-right">
          <div className="flex items-center justify-end gap-1.5 text-sm font-extrabold text-white">
            <Dumbbell className="h-4 w-4 text-yellow-400" />
            {exercise.musculo_principal ?? exercise.musculo}
          </div>
          <p className="text-[11px] text-zinc-400">
            {exercise.dificultad ?? 'Principiante'} · {equipmentLabel}
          </p>
        </div>
      </div>

      {toast && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-xl border border-yellow-400/40 bg-yellow-400/10 px-3.5 py-2 text-xs text-yellow-300"
        >
          {toast}
        </motion.div>
      )}

      {/* Grid principal: Video izquierda + Técnica/Errores derecha */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Columna izquierda: Espacio de video + 4 métricas */}
        <div className="space-y-3 lg:col-span-5">
          <div className="relative flex aspect-video w-full flex-col items-center justify-center overflow-hidden rounded-2xl border border-zinc-800 bg-gradient-to-br from-[#161820] to-[#0d0e12] p-6 text-center">
            <div className="absolute top-3 right-3 flex rounded-xl border border-zinc-800 bg-black/70 p-1 backdrop-blur">
              <button
                type="button"
                onClick={() => setCameraAngle('frontal')}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                  cameraAngle === 'frontal'
                    ? 'bg-zinc-800 text-white'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Vista Frontal
              </button>
              <button
                type="button"
                onClick={() => setCameraAngle('lateral')}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                  cameraAngle === 'lateral'
                    ? 'bg-zinc-800 text-white'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Vista Lateral
              </button>
            </div>

            <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full border border-yellow-400/40 bg-yellow-400/15 text-yellow-400">
              <Film className="h-6 w-6" />
            </div>
            <p className="text-sm font-extrabold text-white">Video en preparación</p>
            <p className="mt-1 max-w-xs text-xs text-zinc-400">
              Próximamente demostración en {cameraAngle === 'frontal' ? 'Vista Frontal' : 'Vista Lateral'} para {exercise.nombre}.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 rounded-2xl border border-zinc-800 bg-[#14161c] p-3.5 sm:grid-cols-4">
            <div className="space-y-0.5">
              <span className="flex items-center gap-1 text-[10px] text-zinc-400">
                <Calendar className="h-3 w-3 text-zinc-500" />
                Series sugeridas
              </span>
              <p className="text-xs font-extrabold text-white">
                {exercise.series ?? '4 series'}
              </p>
            </div>
            <div className="space-y-0.5">
              <span className="flex items-center gap-1 text-[10px] text-zinc-400">
                <Repeat className="h-3 w-3 text-zinc-500" />
                Repeticiones
              </span>
              <p className="text-xs font-extrabold text-white">
                {exercise.repeticiones ?? '10-12 reps'}
              </p>
            </div>
            <div className="space-y-0.5">
              <span className="flex items-center gap-1 text-[10px] text-zinc-400">
                <Clock className="h-3 w-3 text-zinc-500" />
                Descanso
              </span>
              <p className="text-xs font-extrabold text-white">
                {exercise.tiempo_descanso ?? '90 seg'}
              </p>
            </div>
            <div className="space-y-0.5">
              <span className="flex items-center gap-1 text-[10px] text-zinc-400">
                <Timer className="h-3 w-3 text-zinc-500" />
                Tempo
              </span>
              <p className="text-xs font-extrabold text-white">2-0-1-1</p>
            </div>
          </div>
        </div>

        {/* Columna derecha: Técnica correcta + Errores comunes + Músculo + Botones */}
        <div className="space-y-3 lg:col-span-7">
          <div className="grid gap-3 sm:grid-cols-2">
            {/* Técnica Correcta */}
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-950/20 p-4">
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-xs font-black tracking-wide text-emerald-400 uppercase">
                  <CheckCircle2 className="h-4 w-4" />
                  Técnica correcta
                </span>
                <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[9px] font-bold text-emerald-300 uppercase">
                  Recomendado
                </span>
              </div>
              <div className="space-y-2">
                {goodPractices.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-2 rounded-xl border border-emerald-500/20 bg-emerald-950/35 px-3 py-2 text-xs text-zinc-200"
                  >
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Errores Comunes */}
            <div className="rounded-2xl border border-red-500/30 bg-red-950/20 p-4">
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-xs font-black tracking-wide text-red-400 uppercase">
                  <AlertTriangle className="h-4 w-4" />
                  Errores comunes
                </span>
                <span className="rounded-full border border-red-500/30 bg-red-500/10 px-2 py-0.5 text-[9px] font-bold text-red-300 uppercase">
                  Evitar
                </span>
              </div>
              <div className="space-y-2">
                {badPractices.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-2 rounded-xl border border-red-500/20 bg-red-950/35 px-3 py-2 text-xs text-zinc-200"
                  >
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-400" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Músculo Principal & Consejo Clave */}
          <div className="rounded-2xl border border-zinc-800 bg-[#14161c] p-4">
            <div className="flex items-start gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-zinc-800 bg-[#1c1e26] text-yellow-400">
                <Dumbbell className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <p className="text-[11px] text-zinc-400">Músculo Principal</p>
                <p className="text-sm font-extrabold text-white">
                  {exercise.musculo_principal ?? exercise.musculo}
                  {exercise.musculos_secundarios && exercise.musculos_secundarios.length > 0 && (
                    <span className="font-semibold text-zinc-400">
                      {' '}
                      · Secundarios: {exercise.musculos_secundarios.join(', ')}
                    </span>
                  )}
                </p>
                {exercise.descripcion && (
                  <p className="pt-1 text-xs text-zinc-400">
                    <span className="font-semibold text-zinc-300">Consejo clave: </span>
                    {exercise.descripcion}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Botones de acción */}
          <div className="flex flex-wrap items-center gap-2.5">
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={() => onAddToRoutine(exercise)}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-yellow-400 px-4 py-3 text-xs font-black text-black shadow-[0_0_18px_rgba(250,204,21,0.22)] hover:bg-yellow-300"
            >
              <Plus className="h-4 w-4" />
              Añadir a mi Rutina
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={handleToggleFavorite}
              className={`flex items-center gap-1.5 rounded-xl border px-3.5 py-3 text-xs font-bold transition ${
                isFavorite
                  ? 'border-yellow-400/60 bg-yellow-400/15 text-yellow-400'
                  : 'border-zinc-800 bg-[#14161c] text-zinc-300 hover:border-zinc-700'
              }`}
            >
              <Star className={`h-3.5 w-3.5 ${isFavorite ? 'fill-current' : ''}`} />
              {isFavorite ? 'En favoritos' : 'Guardar en favoritos'}
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={() => setIsLearned((prev) => !prev)}
              className={`flex items-center gap-1.5 rounded-xl border px-3.5 py-3 text-xs font-bold transition ${
                isLearned
                  ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-400'
                  : 'border-zinc-800 bg-[#14161c] text-zinc-300 hover:border-zinc-700'
              }`}
            >
              <Check className="h-3.5 w-3.5" />
              {isLearned ? 'Aprendido' : 'Marcar como aprendido'}
            </motion.button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
