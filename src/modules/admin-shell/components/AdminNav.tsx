'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Coffee, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useAdminLogout } from '@/modules/admin-auth/auth.hooks';

const LINKS = [
  { href: '/admin/orders', label: 'Órdenes' },
  { href: '/admin/menu', label: 'Menú' },
  { href: '/admin/settings', label: 'Configuración' },
];

export function AdminNav({ adminEmail }: { adminEmail: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const logout = useAdminLogout();

  const handleLogout = async () => {
    try {
      await logout.mutateAsync();
    } finally {
      router.replace('/admin/login');
    }
  };

  return (
    <header className="border-b border-[var(--nuna-border)] bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--nuna-espresso)] text-white">
            <Coffee className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="leading-tight">
            <p className="text-sm font-black">Nuna Coffee · Admin</p>
            <p className="text-xs text-stone-600">{adminEmail}</p>
          </div>
        </div>
        <nav aria-label="Navegación de administración" className="flex flex-wrap items-center gap-1">
          {LINKS.map((link) => {
            const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? 'page' : undefined}
                className={`rounded-lg px-3 py-2 text-sm font-semibold ${
                  active
                    ? 'bg-[var(--nuna-espresso)] text-white'
                    : 'text-[var(--nuna-espresso)] hover:bg-stone-100'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => void handleLogout()}
            disabled={logout.isPending}
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Salir
          </Button>
        </nav>
      </div>
    </header>
  );
}
