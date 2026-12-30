export type MuscleGroup =
  | 'Pecho'
  | 'Abdomen'
  | 'Hombros'
  | 'Bíceps'
  | 'Tríceps'
  | 'Antebrazos'
  | 'Espalda'
  | 'Dorsales'
  | 'Trapecio'
  | 'Glúteos'
  | 'Aductores'
  | 'Abductores'
  | 'Cuádriceps'
  | 'Femorales'
  | 'Pantorrillas';

export interface RoutineExercise {
  ejercicioId: string;
  nombre: string;
  series: string;
  repeticiones: string;
  tiempoDescanso: string;
}

export interface OfficialRoutine {
  id: string;
  nombre: string;
  etiqueta: string;
  musculos: MuscleGroup[];
  ejerciciosCount: number;
  descripcion: string;
  ejercicios: RoutineExercise[];
}

export interface ExerciseItem {
  id: string;
  nombre: string;
  tipo_equipo: 'maquina' | 'peso_libre' | 'sin_maquina';
  maquina_id?: string | null;
  maquina_nombre?: string | null;
  musculo: string;
  musculo_principal?: string | null;
  musculos_secundarios?: string[];
  dificultad?: string;
  series?: string;
  repeticiones?: string;
  tiempo_descanso?: string;
  descripcion?: string;
  buenas_practicas?: string[];
  malas_practicas?: string[];
}

export interface AuthUser {
  id: string;
  email?: string;
  nombreUsuario?: string;
}
