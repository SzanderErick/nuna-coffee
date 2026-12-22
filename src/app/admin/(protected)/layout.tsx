import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { getAdminEmails } from '@/lib/env';
import { getSupabaseServerClient } from '@/lib/supabase/server';
import { AdminLayout } from '@/modules/admin-shell/components/AdminLayout';

export const dynamic = 'force-dynamic';

export default async function AdminProtectedLayout({ children }: { children: ReactNode }) {
  const supabase = await getSupabaseServerClient();
  if (!supabase) redirect('/admin/login');
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user?.email) {
    redirect('/admin/login');
  }
  const email = data.user.email.toLowerCase();
  const allowlist = getAdminEmails();
  if (allowlist.length > 0 && !allowlist.includes(email)) {
    redirect('/admin/login?error=forbidden');
  }
  return <AdminLayout adminEmail={email}>{children}</AdminLayout>;
}
