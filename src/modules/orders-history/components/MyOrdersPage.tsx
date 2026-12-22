'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, PackageSearch, Search } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { COPY } from '@/lib/copy/es-BO';
import { formatBs } from '@/lib/domain/money';
import { formatLocalDateTime } from '@/lib/domain/time';
import { StoreHeader } from '@/modules/catalog/components/StoreHeader';
import { loadSavedOrders, type SavedOrder } from '../savedOrders';

const TOKEN_REGEX = /^[A-Za-z0-9_-]{32}$/;

export function MyOrdersPage() {
  const [orders, setOrders] = useState<SavedOrder[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [query, setQuery] = useState('');

  useEffect(() => {
    setOrders(loadSavedOrders());
    setHydrated(true);
  }, []);

  const normalizedQuery = query.trim().toLowerCase();
  const filtered = useMemo(() => {
    if (!normalizedQuery) return orders;
    return orders.filter(
      (order) =>
        order.orderNumber.toLowerCase().includes(normalizedQuery) ||
        order.trackingToken.toLowerCase().includes(normalizedQuery),
    );
  }, [orders, normalizedQuery]);

  const tokenCandidate = query.trim();
  const isTokenQuery = TOKEN_REGEX.test(tokenCandidate);

  return (
    <div className="min-h-dvh bg-[var(--nuna-cream)]">
      <StoreHeader />
      <main id="contenido" className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-6 sm:px-6">
        <header>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--nuna-caramel-dark)]">
            {COPY.brand}
          </p>
          <h1 className="mt-1 font-serif text-3xl font-bold tracking-tight text-[var(--nuna-espresso)]">
            Mis pedidos
          </h1>
          <p className="mt-1 text-sm text-stone-600">
            Pedidos guardados en este dispositivo para acceder rápido a su seguimiento. No necesitas
            crear una cuenta.
          </p>
        </header>

        {hydrated && orders.length > 0 ? (
          <div className="flex flex-col gap-2">
            <label htmlFor="my-orders-search" className="sr-only">
              Buscar pedido
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A5A36]"
                aria-hidden="true"
              />
              <input
                id="my-orders-search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Buscar por número de pedido o código de seguimiento"
                className="w-full rounded-full border border-[var(--nuna-border)] bg-white py-3 pl-11 pr-4 text-sm text-[#2A1A14] shadow-sm placeholder:text-stone-400 focus:border-[#C68B59] focus:outline-none"
              />
            </div>
            {isTokenQuery ? (
              <p className="text-xs text-stone-700">
                <Link
                  href={`/order/${tokenCandidate}`}
                  className="font-bold text-[var(--nuna-caramel-dark)] underline underline-offset-2"
                >
                  Abrir seguimiento con este código
                </Link>
              </p>
            ) : null}
          </div>
        ) : null}

        {!hydrated ? (
          <div className="flex flex-col gap-3" aria-busy="true">
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        ) : orders.length === 0 ? (
          <EmptyState
            title="Aún no tienes pedidos guardados"
            description="Cuando realices un pedido en este dispositivo, aparecerá aquí para volver a su seguimiento."
            action={
              <Link
                href="/"
                className="inline-flex items-center justify-center rounded-full bg-[var(--nuna-espresso)] px-5 py-2.5 text-sm font-bold text-[#FAF6F1]"
              >
                Ver menú
              </Link>
            }
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No encontramos ese pedido"
            description="Revisa el número de pedido o el código de seguimiento e inténtalo de nuevo."
            action={
              <Button variant="secondary" size="sm" onClick={() => setQuery('')}>
                Limpiar búsqueda
              </Button>
            }
          />
        ) : (
          <ul className="flex flex-col gap-3">
            {filtered.map((order) => (
              <li
                key={order.orderNumber}
                className="rounded-2xl border border-[var(--nuna-border)] bg-white p-4 shadow-sm sm:p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">
                      Pedido
                    </p>
                    <h2 className="font-serif text-xl font-bold text-[var(--nuna-espresso)]">
                      {order.orderNumber}
                    </h2>
                    <p className="mt-0.5 text-xs text-stone-600">
                      {formatLocalDateTime(order.createdAt)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-black text-[var(--nuna-espresso)]">
                      {formatBs(order.totalCents)}
                    </p>
                    <Badge tone="info">{COPY.statuses.fulfillment[order.fulfillmentType]}</Badge>
                  </div>
                </div>
                <p className="mt-3 text-sm font-semibold text-stone-700">
                  Cliente: {order.customerName}
                </p>
                <p className="mt-1 break-all text-xs text-stone-500">
                  Código: <span className="font-mono">{order.trackingToken}</span>
                </p>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                  <Link
                    href={`/order/${order.trackingToken}`}
                    className="inline-flex min-h-10 items-center gap-2 rounded-full bg-[var(--nuna-espresso)] px-4 py-2 text-sm font-bold text-[#FAF6F1] transition hover:bg-[#3B231A]"
                  >
                    Ver seguimiento
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <span className="inline-flex items-center gap-1 text-xs text-stone-500">
                    <PackageSearch className="h-3.5 w-3.5" aria-hidden="true" />
                    Guardado en este dispositivo
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
