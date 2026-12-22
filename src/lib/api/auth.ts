import { AppError } from '@/lib/domain/errors';
import { getAdminEmails } from '@/lib/env';
import { getSupabaseServerClient } from '@/lib/supabase/server';

export interface AdminUser {
  id: string;
  email: string;
}

export async function requireAdmin(): Promise<AdminUser> {
  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    throw new AppError('UNAUTHENTICATED');
  }
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user?.email) {
    throw new AppError('UNAUTHENTICATED');
  }
  const email = data.user.email.toLowerCase();
  const allowlist = getAdminEmails();
  if (allowlist.length > 0 && !allowlist.includes(email)) {
    throw new AppError('FORBIDDEN');
  }
  return { id: data.user.id, email };
}

export function isEmailAllowed(email: string): boolean {
  const allowlist = getAdminEmails();
  return allowlist.length === 0 || allowlist.includes(email.trim().toLowerCase());
}
