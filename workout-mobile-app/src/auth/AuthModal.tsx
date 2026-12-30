import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowRight, Eye, EyeOff, Lock, Mail, User, X } from 'lucide-react';
import { useAuth } from './AuthContext';

type AuthMode = 'login' | 'register' | 'recover' | 'reset';

const loginSchema = z.object({
  identifier: z.string().trim().min(2, 'Ingresa tu usuario o correo electrónico'),
  password: z.string().min(6, 'Mínimo 6 caracteres'),
});

const registerSchema = z.object({
  nombreUsuario: z.string().trim().min(2, 'Mínimo 2 caracteres').max(40, 'Máximo 40 caracteres'),
  email: z.string().trim().email('Ingresa un correo electrónico válido'),
  password: z.string().min(6, 'Mínimo 6 caracteres'),
});

const recoverSchema = z.object({
  email: z.string().trim().email('Ingresa un correo electrónico válido'),
});

const resetSchema = z
  .object({
    newPassword: z.string().min(6, 'Mínimo 6 caracteres'),
    confirmPassword: z.string().min(6, 'Confirma tu nueva contraseña'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Las contraseñas no coinciden',
    path: ['confirmPassword'],
  });

export function AuthModal() {
  const {
    isAuthModalOpen,
    recoveryToken,
    closeAuthModal,
    clearRecoveryToken,
    login,
    register,
    recoverPassword,
    resetPassword,
  } = useAuth();

  const [mode, setMode] = useState<AuthMode>('login');
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [serverInfo, setServerInfo] = useState<string | null>(null);

  useEffect(() => {
    if (recoveryToken) {
      setMode('reset');
    }
  }, [recoveryToken]);

  const loginForm = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    mode: 'onTouched',
  });

  const registerForm = useForm<z.infer<typeof registerSchema>>({
    resolver: zodResolver(registerSchema),
    mode: 'onTouched',
  });

  const recoverForm = useForm<z.infer<typeof recoverSchema>>({
    resolver: zodResolver(recoverSchema),
    mode: 'onTouched',
  });

  const resetForm = useForm<z.infer<typeof resetSchema>>({
    resolver: zodResolver(resetSchema),
    mode: 'onTouched',
  });

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setServerError(null);
    setServerInfo(null);
  };

  const handleLogin = loginForm.handleSubmit(async (values) => {
    setServerError(null);
    try {
      await login(values.identifier, values.password);
    } catch (err) {
      setServerError((err as Error).message);
    }
  });

  const handleRegister = registerForm.handleSubmit(async (values) => {
    setServerError(null);
    try {
      await register(values.email, values.password, values.nombreUsuario);
    } catch (err) {
      setServerError((err as Error).message);
    }
  });

  const handleRecover = recoverForm.handleSubmit(async (values) => {
    setServerError(null);
    setServerInfo(null);
    try {
      const msg = await recoverPassword(values.email);
      setServerInfo(msg);
    } catch (err) {
      setServerError((err as Error).message);
    }
  });

  const handleReset = resetForm.handleSubmit(async (values) => {
    if (!recoveryToken) return;
    setServerError(null);
    setServerInfo(null);
    try {
      const msg = await resetPassword(recoveryToken, values.newPassword);
      setServerInfo(msg);
      setMode('login');
    } catch (err) {
      setServerError((err as Error).message);
    }
  });

  return (
    <AnimatePresence>
      {isAuthModalOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#090a0d]/95 p-4 backdrop-blur-md"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="relative w-full max-w-sm rounded-3xl border border-zinc-800/80 bg-[#0d0e12] p-6 shadow-2xl"
          >
        <button
          type="button"
          onClick={() => {
            clearRecoveryToken();
            closeAuthModal();
          }}
          className="absolute top-4 right-4 rounded-full p-1.5 text-zinc-500 hover:bg-zinc-800 hover:text-white"
          aria-label="Cerrar"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Logo WorkOut Black */}
        <div className="mb-6 flex justify-center pt-1">
          <img
            src="/images/workout-black-logo.png"
            alt="WorkOut Black"
            className="h-10 w-auto object-contain"
          />
        </div>

        {(mode === 'login' || mode === 'register') && (
          <div className="mb-5 grid grid-cols-2 rounded-2xl border border-zinc-800 bg-[#14151a] p-1">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`rounded-xl py-2 text-xs font-extrabold tracking-wide transition ${
                mode === 'login'
                  ? 'bg-[#2a2b32] text-white shadow'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              INICIAR SESIÓN
            </button>
            <button
              type="button"
              onClick={() => switchMode('register')}
              className={`rounded-xl py-2 text-xs font-extrabold tracking-wide transition ${
                mode === 'register'
                  ? 'bg-[#2a2b32] text-white shadow'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              CREAR CUENTA
            </button>
          </div>
        )}

        {/* LOGIN */}
        {mode === 'login' && (
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label className="flex items-center gap-1.5 text-[11px] font-extrabold tracking-wider text-zinc-200 uppercase">
                <User className="h-3.5 w-3.5 text-zinc-300" />
                Usuario o correo
              </label>
              <input
                type="text"
                placeholder="atleta_workout o correo"
                {...loginForm.register('identifier')}
                className="w-full rounded-2xl border border-zinc-800 bg-[#121318] px-4 py-3 text-sm text-white placeholder-zinc-500 outline-none focus:border-yellow-400"
              />
              {loginForm.formState.errors.identifier && (
                <p className="text-[11px] text-red-400">
                  {loginForm.formState.errors.identifier.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="flex items-center gap-1.5 text-[11px] font-extrabold tracking-wider text-zinc-200 uppercase">
                <Lock className="h-3.5 w-3.5 text-zinc-300" />
                Contraseña
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  {...loginForm.register('password')}
                  className="w-full rounded-2xl border border-zinc-800 bg-[#121318] py-3 pr-11 pl-4 text-sm text-white placeholder-zinc-500 outline-none focus:border-yellow-400"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute top-1/2 right-3.5 -translate-y-1/2 text-zinc-400 hover:text-white"
                  aria-label="Ver contraseña"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {loginForm.formState.errors.password && (
                <p className="text-[11px] text-red-400">
                  {loginForm.formState.errors.password.message}
                </p>
              )}

              <div className="flex justify-end pt-0.5">
                <button
                  type="button"
                  onClick={() => switchMode('recover')}
                  className="text-xs font-bold text-yellow-400 underline underline-offset-2 hover:text-yellow-300"
                >
                  ¿Olvidaste tu contraseña?
                </button>
              </div>
            </div>

            {serverError && <p className="text-xs font-medium text-red-400">{serverError}</p>}
            {serverInfo && <p className="text-xs font-medium text-emerald-400">{serverInfo}</p>}

            <div className="space-y-2.5 pt-1">
              <button
                type="submit"
                disabled={loginForm.formState.isSubmitting}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-yellow-400 py-3.5 text-sm font-black tracking-wide text-black shadow-[0_0_24px_rgba(250,204,21,0.35)] transition hover:bg-yellow-300 disabled:opacity-50"
              >
                {loginForm.formState.isSubmitting ? 'ENTRAND0...' : 'ENTRAR A MI CUENTA'}
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={closeAuthModal}
                className="w-full rounded-2xl border border-zinc-800 bg-[#121318] py-3 text-xs font-bold text-zinc-300 hover:border-zinc-700 hover:text-white"
              >
                Continuar como Invitado
              </button>
            </div>
          </form>
        )}

        {/* REGISTER */}
        {mode === 'register' && (
          <form onSubmit={handleRegister} className="space-y-3.5">
            <div className="space-y-1">
              <label className="flex items-center gap-1.5 text-[11px] font-extrabold tracking-wider text-zinc-200 uppercase">
                <User className="h-3.5 w-3.5 text-zinc-300" />
                Nombre de atleta
              </label>
              <input
                type="text"
                placeholder="ej. atleta_workout"
                {...registerForm.register('nombreUsuario')}
                className="w-full rounded-2xl border border-zinc-800 bg-[#121318] px-4 py-3 text-sm text-white placeholder-zinc-500 outline-none focus:border-yellow-400"
              />
              {registerForm.formState.errors.nombreUsuario && (
                <p className="text-[11px] text-red-400">
                  {registerForm.formState.errors.nombreUsuario.message}
                </p>
              )}
            </div>

            <div className="space-y-1">
              <label className="flex items-center gap-1.5 text-[11px] font-extrabold tracking-wider text-zinc-200 uppercase">
                <Mail className="h-3.5 w-3.5 text-zinc-300" />
                Correo electrónico
              </label>
              <input
                type="email"
                placeholder="tu@correo.com"
                {...registerForm.register('email')}
                className="w-full rounded-2xl border border-zinc-800 bg-[#121318] px-4 py-3 text-sm text-white placeholder-zinc-500 outline-none focus:border-yellow-400"
              />
              {registerForm.formState.errors.email && (
                <p className="text-[11px] text-red-400">
                  {registerForm.formState.errors.email.message}
                </p>
              )}
            </div>

            <div className="space-y-1">
              <label className="flex items-center gap-1.5 text-[11px] font-extrabold tracking-wider text-zinc-200 uppercase">
                <Lock className="h-3.5 w-3.5 text-zinc-300" />
                Contraseña
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  {...registerForm.register('password')}
                  className="w-full rounded-2xl border border-zinc-800 bg-[#121318] py-3 pr-11 pl-4 text-sm text-white placeholder-zinc-500 outline-none focus:border-yellow-400"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute top-1/2 right-3.5 -translate-y-1/2 text-zinc-400 hover:text-white"
                  aria-label="Ver contraseña"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {registerForm.formState.errors.password && (
                <p className="text-[11px] text-red-400">
                  {registerForm.formState.errors.password.message}
                </p>
              )}
            </div>

            {serverError && <p className="text-xs font-medium text-red-400">{serverError}</p>}

            <div className="space-y-2.5 pt-1">
              <button
                type="submit"
                disabled={registerForm.formState.isSubmitting}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-yellow-400 py-3.5 text-sm font-black tracking-wide text-black shadow-[0_0_24px_rgba(250,204,21,0.35)] transition hover:bg-yellow-300 disabled:opacity-50"
              >
                {registerForm.formState.isSubmitting ? 'CREANDO...' : 'CREAR MI CUENTA'}
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={closeAuthModal}
                className="w-full rounded-2xl border border-zinc-800 bg-[#121318] py-3 text-xs font-bold text-zinc-300 hover:border-zinc-700 hover:text-white"
              >
                Continuar como Invitado
              </button>
            </div>
          </form>
        )}

        {/* RECOVER */}
        {mode === 'recover' && (
          <form onSubmit={handleRecover} className="space-y-4">
            <div className="space-y-1.5">
              <label className="flex items-center gap-1.5 text-[11px] font-extrabold tracking-wider text-zinc-200 uppercase">
                <Mail className="h-3.5 w-3.5 text-zinc-300" />
                Correo de recuperación
              </label>
              <input
                type="email"
                placeholder="tu@correo.com"
                {...recoverForm.register('email')}
                className="w-full rounded-2xl border border-zinc-800 bg-[#121318] px-4 py-3 text-sm text-white placeholder-zinc-500 outline-none focus:border-yellow-400"
              />
              {recoverForm.formState.errors.email && (
                <p className="text-[11px] text-red-400">
                  {recoverForm.formState.errors.email.message}
                </p>
              )}
            </div>

            {serverError && <p className="text-xs font-medium text-red-400">{serverError}</p>}
            {serverInfo && <p className="text-xs font-medium text-emerald-400">{serverInfo}</p>}

            <div className="space-y-2.5 pt-1">
              <button
                type="submit"
                disabled={recoverForm.formState.isSubmitting}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-yellow-400 py-3.5 text-sm font-black tracking-wide text-black shadow-[0_0_24px_rgba(250,204,21,0.35)] transition hover:bg-yellow-300 disabled:opacity-50"
              >
                {recoverForm.formState.isSubmitting ? 'ENVIANDO...' : 'ENVIAR ENLACE'}
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="w-full rounded-2xl border border-zinc-800 bg-[#121318] py-3 text-xs font-bold text-zinc-300 hover:border-zinc-700 hover:text-white"
              >
                Volver a Iniciar Sesión
              </button>
            </div>
          </form>
        )}

        {/* RESET PASSWORD */}
        {mode === 'reset' && (
          <form onSubmit={handleReset} className="space-y-4">
            <p className="text-center text-xs text-zinc-400">
              Ingresa tu nueva contraseña para completar la recuperación.
            </p>
            <div className="space-y-1.5">
              <label className="flex items-center gap-1.5 text-[11px] font-extrabold tracking-wider text-zinc-200 uppercase">
                <Lock className="h-3.5 w-3.5 text-zinc-300" />
                Nueva contraseña
              </label>
              <input
                type="password"
                placeholder="••••••••"
                {...resetForm.register('newPassword')}
                className="w-full rounded-2xl border border-zinc-800 bg-[#121318] px-4 py-3 text-sm text-white placeholder-zinc-500 outline-none focus:border-yellow-400"
              />
              {resetForm.formState.errors.newPassword && (
                <p className="text-[11px] text-red-400">
                  {resetForm.formState.errors.newPassword.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="flex items-center gap-1.5 text-[11px] font-extrabold tracking-wider text-zinc-200 uppercase">
                <Lock className="h-3.5 w-3.5 text-zinc-300" />
                Confirmar contraseña
              </label>
              <input
                type="password"
                placeholder="••••••••"
                {...resetForm.register('confirmPassword')}
                className="w-full rounded-2xl border border-zinc-800 bg-[#121318] px-4 py-3 text-sm text-white placeholder-zinc-500 outline-none focus:border-yellow-400"
              />
              {resetForm.formState.errors.confirmPassword && (
                <p className="text-[11px] text-red-400">
                  {resetForm.formState.errors.confirmPassword.message}
                </p>
              )}
            </div>

            {serverError && <p className="text-xs font-medium text-red-400">{serverError}</p>}

            <button
              type="submit"
              disabled={resetForm.formState.isSubmitting}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-yellow-400 py-3.5 text-sm font-black tracking-wide text-black shadow-[0_0_24px_rgba(250,204,21,0.35)] transition hover:bg-yellow-300 disabled:opacity-50"
            >
              {resetForm.formState.isSubmitting ? 'GUARDANDO...' : 'GUARDAR CONTRASEÑA'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
