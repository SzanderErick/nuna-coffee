'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Coffee, LogIn } from 'lucide-react';
import { ApiError } from '@/lib/api/client';
import { Button } from '@/components/ui/Button';
import { Field, inputClasses } from '@/components/ui/Field';
import { useAdminLogin } from '../auth.hooks';

export function AdminLoginPage({ nextPath = '/admin/orders' }: { nextPath?: string }) {
  const router = useRouter();
  const login = useAdminLogin();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError('Ingresa tu correo y contraseña.');
      return;
    }
    try {
      await login.mutateAsync({ email: email.trim(), password });
      router.replace(nextPath.startsWith('/admin') ? nextPath : '/admin/orders');
    } catch (caught) {
      if (caught instanceof ApiError) {
        if (caught.code === 'INVALID_CREDENTIALS') {
          setError('Correo o contraseña incorrectos.');
        } else if (caught.code === 'FORBIDDEN') {
          setError('No tienes permisos para acceder al panel.');
        } else if (caught.code === 'TOO_MANY_REQUESTS') {
          setError('Demasiados intentos. Espera un momento e inténtalo de nuevo.');
        } else if (caught.code === 'INTERNAL_ERROR') {
          setError('El acceso administrativo no está configurado. Revisa las variables de Supabase.');
        } else {
          setError(caught.message);
        }
      } else {
        setError('No pudimos iniciar sesión. Inténtalo de nuevo.');
      }
    }
  };

  return (
    <main id="contenido" className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4 py-10">
      <section className="rounded-2xl border border-[var(--nuna-border)] bg-white p-6 shadow-sm">
        <div className="mb-5 flex items-center gap-2">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--nuna-espresso)] text-white">
            <Coffee className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-stone-600">Nuna Coffee</p>
            <h1 className="text-2xl font-black tracking-tight">Acceso administrador</h1>
          </div>
        </div>

        {error ? (
          <div role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
            {error}
          </div>
        ) : null}

        <form onSubmit={(event) => void handleSubmit(event)} noValidate className="flex flex-col gap-4">
          <Field label="Correo electrónico" htmlFor="admin-email" required>
            <input
              id="admin-email"
              type="email"
              autoComplete="email"
              className={inputClasses}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="admin@nunacoffee.local"
            />
          </Field>
          <Field label="Contraseña" htmlFor="admin-password" required>
            <input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              className={inputClasses}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </Field>
          <Button type="submit" size="lg" disabled={login.isPending}>
            <LogIn className="h-4 w-4" aria-hidden="true" />
            {login.isPending ? 'Ingresando…' : 'Ingresar'}
          </Button>
        </form>
        <p className="mt-4 text-xs text-stone-600">
          Acceso exclusivo para administradores de Nuna Coffee. Los clientes no necesitan cuenta.
        </p>
      </section>
    </main>
  );
}
