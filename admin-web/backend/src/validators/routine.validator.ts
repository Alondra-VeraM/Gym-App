import { z } from 'zod';

export const saveRoutineSchema = z.object({
  nombre: z.string().min(2, 'El nombre debe tener al menos 2 caracteres').max(80),
  descripcion: z.string().max(300).optional(),
  dias: z.array(z.string()).min(1, 'Selecciona al menos un día'),
  ejercicios: z
    .array(
      z.object({
        ejercicioId: z.string().min(1),
        nombre: z.string().min(1),
        series: z.string().default('4 series'),
        repeticiones: z.string().default('10-12 reps'),
        tiempoDescanso: z.string().default('90 seg'),
      }),
    )
    .min(1, 'La rutina debe incluir al menos un ejercicio'),
});

export const loginCredentialsSchema = z.object({
  identifier: z.string().min(2, 'Ingresa tu usuario o correo'),
  password: z.string().min(6, 'La contraseña debe tener al menos 6 caracteres'),
});

export const authCredentialsSchema = z.object({
  email: z.string().email('Correo inválido'),
  password: z.string().min(6, 'La contraseña debe tener al menos 6 caracteres'),
  nombreUsuario: z.string().min(2, 'Mínimo 2 caracteres').max(40).optional(),
});

export const resetPasswordSchema = z.object({
  accessToken: z.string().min(10, 'Token de recuperación inválido'),
  newPassword: z.string().min(6, 'La nueva contraseña debe tener al menos 6 caracteres'),
});
