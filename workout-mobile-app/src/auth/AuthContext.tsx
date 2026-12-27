import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { apiRequest } from '../api/client';
import { AuthUser } from '../types/workout';

interface AuthContextValue {
  user: AuthUser | null;
  isAuthModalOpen: boolean;
  recoveryToken: string | null;
  openAuthModal: (onAuthenticated?: () => void) => void;
  closeAuthModal: () => void;
  clearRecoveryToken: () => void;
  login: (identifier: string, password: string) => Promise<void>;
  register: (email: string, password: string, nombreUsuario: string) => Promise<void>;
  recoverPassword: (email: string) => Promise<string>;
  resetPassword: (accessToken: string, newPassword: string) => Promise<string>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => {
    const raw = localStorage.getItem('gymvett_user');
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  });
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [recoveryToken, setRecoveryToken] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);

  // Detecta el token de recuperación si el usuario vuelve desde el correo de Supabase
  useEffect(() => {
    const hash = window.location.hash.replace(/^#/, '');
    if (!hash) return;
    const params = new URLSearchParams(hash);
    const type = params.get('type');
    const token = params.get('access_token');
    if (type === 'recovery' && token) {
      setRecoveryToken(token);
      setIsAuthModalOpen(true);
      window.history.replaceState(null, '', window.location.pathname);
    }
  }, []);

  const openAuthModal = (onAuthenticated?: () => void) => {
    setPendingAction(() => onAuthenticated ?? null);
    setIsAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    setIsAuthModalOpen(false);
    setPendingAction(null);
  };

  const clearRecoveryToken = () => {
    setRecoveryToken(null);
  };

  const persistSession = (nextUser: AuthUser, token?: string) => {
    setUser(nextUser);
    localStorage.setItem('gymvett_user', JSON.stringify(nextUser));
    if (token) {
      localStorage.setItem('gymvett_access_token', token);
    }
    setIsAuthModalOpen(false);
    if (pendingAction) {
      pendingAction();
      setPendingAction(null);
    }
  };

  const login = async (identifier: string, password: string) => {
    const data = await apiRequest<{
      user: { id: string; email?: string; user_metadata?: { nombre_usuario?: string } };
      session?: { access_token?: string };
    }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, password }),
    });

    persistSession(
      {
        id: data.user.id,
        email: data.user.email,
        nombreUsuario: data.user.user_metadata?.nombre_usuario,
      },
      data.session?.access_token,
    );
  };

  const register = async (email: string, password: string, nombreUsuario: string) => {
    const data = await apiRequest<{
      user: { id: string; email?: string };
      session?: { access_token?: string };
    }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, nombreUsuario }),
    });

    persistSession(
      {
        id: data.user.id,
        email: data.user.email,
        nombreUsuario,
      },
      data.session?.access_token,
    );
  };

  const recoverPassword = async (email: string) => {
    const data = await apiRequest<{ message: string }>('/auth/recover', {
      method: 'POST',
      body: JSON.stringify({
        email,
        redirectTo: `${window.location.origin}/?type=recovery`,
      }),
    });
    return data.message;
  };

  const resetPassword = async (accessToken: string, newPassword: string) => {
    const data = await apiRequest<{ message: string }>('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ accessToken, newPassword }),
    });
    setRecoveryToken(null);
    return data.message;
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('gymvett_user');
    localStorage.removeItem('gymvett_access_token');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthModalOpen,
        recoveryToken,
        openAuthModal,
        closeAuthModal,
        clearRecoveryToken,
        login,
        register,
        recoverPassword,
        resetPassword,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return ctx;
}
