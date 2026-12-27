import { useAuth } from '../auth/AuthContext';

export function ProfileModule() {
  const { user, openAuthModal, logout } = useAuth();

  if (!user) {
    return (
      <div className="rounded-2xl border border-zinc-800 bg-[#14161c] p-6 text-center">
        <h2 className="text-lg font-bold text-white">Modo Invitado</h2>
        <p className="mt-1 text-xs text-zinc-400">
          Inicia sesión o regístrate para guardar tus rutinas personalizadas y registrar tu progreso.
        </p>
        <button
          onClick={() => openAuthModal()}
          className="mt-4 rounded-xl bg-yellow-400 px-5 py-2.5 text-sm font-bold text-black hover:bg-yellow-300"
        >
          Iniciar sesión / Registrarse
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-24">
      <div className="rounded-2xl border border-zinc-800 bg-[#14161c] p-5">
        <h2 className="text-lg font-bold text-white">{user.nombreUsuario ?? 'Atleta'}</h2>
        <p className="text-xs text-zinc-400">{user.email}</p>
        <button
          onClick={logout}
          className="mt-4 rounded-xl border border-zinc-700 px-4 py-2 text-xs font-semibold text-zinc-300 hover:border-red-400 hover:text-red-400"
        >
          Cerrar sesión
        </button>
      </div>
    </div>
  );
}
