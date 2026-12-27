import { createClient } from '@supabase/supabase-js';
import { env } from '../config/env';
import { getSupabaseClient } from '../config/supabase';

export async function loginWithIdentifier(identifier: string, password: string) {
  const supabase = getSupabaseClient();
  let email = identifier.trim();

  if (!email.includes('@')) {
    const { data: resolvedEmail } = await supabase.rpc('resolve_login_email', {
      p_identifier: email,
    });
    if (!resolvedEmail) {
      throw new Error('Usuario o contraseña incorrectos.');
    }
    email = resolvedEmail as string;
  }

  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    throw new Error(error.message);
  }
  return data;
}

export async function registerWithEmail(
  email: string,
  password: string,
  nombreUsuario?: string,
) {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        nombre_usuario: nombreUsuario ?? email.split('@')[0],
        rol: 'usuario',
      },
    },
  });
  if (error) {
    throw new Error(error.message);
  }
  return data;
}

export async function sendPasswordRecovery(email: string, redirectTo?: string) {
  const supabase = getSupabaseClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: redirectTo ?? `${env.corsOrigins[0]}/?type=recovery`,
  });
  if (error) {
    throw new Error(error.message);
  }
  return { message: 'Revisa tu correo: enviamos el enlace para restablecer tu contraseña.' };
}

export async function updatePasswordWithToken(accessToken: string, newPassword: string) {
  const client = createClient(env.supabaseUrl, env.supabaseAnonKey, {
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
  });
  const { error } = await client.auth.updateUser({ password: newPassword });
  if (error) {
    throw new Error(error.message);
  }
  return { message: 'Contraseña actualizada correctamente. Ya puedes iniciar sesión.' };
}
