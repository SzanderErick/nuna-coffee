import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseAdminConfig } from '@/lib/env';
import { AppError } from '@/lib/domain/errors';

let cached: { key: string; client: SupabaseClient } | null = null;

/**
 * Server-only Supabase client using the service-role key.
 * Never import this module from client components.
 */
export function getSupabaseAdmin(): SupabaseClient {
  const config = getSupabaseAdminConfig();
  if (!config) {
    throw new AppError('INTERNAL_ERROR', 'Supabase no está configurado en el servidor.');
  }
  const cacheKey = `${config.url}:${config.serviceRoleKey.slice(-6)}`;
  if (cached && cached.key === cacheKey) return cached.client;
  const client = createClient(config.url, config.serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  cached = { key: cacheKey, client };
  return client;
}

export function requireSupabaseAdmin(): SupabaseClient {
  return getSupabaseAdmin();
}
