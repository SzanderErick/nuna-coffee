import { z } from 'zod';
import { AppError } from '@/lib/domain/errors';
import { isEmailAllowed } from '@/lib/api/auth';
import { logEvent } from '@/lib/api/log';
import { enforceRateLimit, getClientIp } from '@/lib/api/rate-limit';
import { handleApiError, jsonOk } from '@/lib/api/response';
import { parseJsonBody, parseWithSchema } from '@/lib/api/validation';
import { getSupabasePublicConfig } from '@/lib/env';
import { getSupabaseServerClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(128),
});

export async function POST(request: Request) {
  try {
    enforceRateLimit(`admin-login:${getClientIp(request)}`, 10, 60_000);
    const body = await parseJsonBody(request);
    const { email, password } = parseWithSchema(loginSchema, body);
    const normalizedEmail = email.trim().toLowerCase();

    if (!getSupabasePublicConfig()) {
      throw new AppError('INTERNAL_ERROR', 'Supabase Auth no está configurado.');
    }
    const supabase = await getSupabaseServerClient();
    if (!supabase) throw new AppError('INTERNAL_ERROR', 'Supabase Auth no está configurado.');

    const { data, error } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });

    if (error || !data.user?.email) {
      logEvent('warn', 'admin_login_failed', { reason: 'invalid_credentials' });
      throw new AppError('INVALID_CREDENTIALS');
    }

    if (!isEmailAllowed(data.user.email)) {
      await supabase.auth.signOut().catch(() => undefined);
      logEvent('warn', 'admin_login_failed', { reason: 'not_allowlisted', adminId: data.user.id });
      throw new AppError('FORBIDDEN');
    }

    logEvent('info', 'admin_login_success', { adminId: data.user.id });
    return jsonOk({ id: data.user.id, email: data.user.email.toLowerCase() });
  } catch (error) {
    return handleApiError(error);
  }
}
