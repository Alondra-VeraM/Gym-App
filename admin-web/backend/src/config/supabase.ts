import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { env, isSupabaseConfigured } from './env';

let publicClient: SupabaseClient | null = null;
let adminClient: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient {
  if (!isSupabaseConfigured()) {
    throw new Error('Supabase no está configurado. Revisa SUPABASE_URL y SUPABASE_ANON_KEY en .env');
  }
  if (!publicClient) {
    publicClient = createClient(env.supabaseUrl, env.supabaseAnonKey);
  }
  return publicClient;
}

export function getSupabaseAdminClient(): SupabaseClient {
  if (!env.supabaseUrl || !env.supabaseServiceRoleKey) {
    throw new Error('Supabase admin no está configurado. Revisa SUPABASE_SERVICE_ROLE_KEY en .env');
  }
  if (!adminClient) {
    adminClient = createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
  }
  return adminClient;
}
