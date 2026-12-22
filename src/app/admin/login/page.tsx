import { AdminLoginPage } from '@/modules/admin-auth/components/AdminLoginPage';

export const dynamic = 'force-dynamic';

export default async function AdminLoginRoutePage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  const nextPath =
    params.next && params.next.startsWith('/admin') ? params.next : '/admin/orders';
  return <AdminLoginPage nextPath={nextPath} />;
}
