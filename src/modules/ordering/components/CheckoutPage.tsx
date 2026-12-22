'use client';

import { useState } from 'react';
import Link from 'next/link';
import { COPY } from '@/lib/copy/es-BO';
import { StoreHeader } from '@/modules/catalog/components/StoreHeader';
import { useStoreStatus } from '@/modules/catalog/catalog.hooks';
import { selectCartTotal, useCartStore } from '@/modules/cart/cart.store';
import { formatBs } from '@/lib/domain/money';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';
import { saveOrderToHistory } from '@/modules/orders-history/savedOrders';
import { useCreateOrder } from '../ordering.hooks';
import type { OrderCreatePayload } from '../ordering.schemas';
import type { OrderCreatedResponse } from '../ordering.types';
import { CheckoutForm } from './CheckoutForm';
import { OrderConfirmation } from './OrderConfirmation';

export function CheckoutPage() {
  const lines = useCartStore((state) => state.lines);
  const clear = useCartStore((state) => state.clear);
  const updateNote = useCartStore((state) => state.updateNote);
  const totalCents = useCartStore(selectCartTotal);
  const { data: store, isLoading, isError, refetch } = useStoreStatus();
  const { submit, isPending, error, reset } = useCreateOrder();
  const [confirmation, setConfirmation] = useState<OrderCreatedResponse | null>(null);

  if (confirmation) {
    return <OrderConfirmation order={confirmation} />;
  }

  const handleSubmit = async (
    payload: OrderCreatePayload,
    proof: File | null,
  ): Promise<OrderCreatedResponse | null> => {
    const order = await submit(payload, proof);
    if (order) {
      saveOrderToHistory({
        orderNumber: order.orderNumber,
        trackingToken: order.trackingToken,
        createdAt: order.createdAt,
        totalCents: order.totalCents,
        customerName: payload.customerName,
        fulfillmentType: order.fulfillmentType,
      });
      clear();
      setConfirmation(order);
    }
    return order;
  };

  return (
    <div className="min-h-dvh">
      <StoreHeader />
      <main id="contenido" className="mx-auto max-w-5xl px-4 py-5">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-black tracking-tight">{COPY.checkout.title}</h1>
            <p className="text-sm text-stone-600">{COPY.brand} · Potosí, Bolivia</p>
          </div>
          <Link href="/" className="text-sm font-semibold text-[var(--nuna-caramel-dark)] underline underline-offset-2">
            {COPY.confirmation.backToMenu}
          </Link>
        </div>

        {isLoading ? (
          <div className="flex flex-col gap-4" aria-busy="true">
            <Skeleton className="h-40 w-full" />
            <Skeleton className="h-64 w-full" />
          </div>
        ) : isError || !store ? (
          <ErrorState message={COPY.menu.menuError} onRetry={() => void refetch()} />
        ) : lines.length === 0 ? (
          <EmptyState
            title={COPY.cart.empty}
            action={
              <Link
                href="/"
                className="inline-flex items-center justify-center rounded-lg bg-[var(--nuna-espresso)] px-4 py-2.5 text-sm font-semibold text-white"
              >
                {COPY.cart.browseMenu}
              </Link>
            }
          />
        ) : (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
            <div>
              {!store.orderingAvailable ? (
                <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900" role="status">
                  {COPY.store.closedBanner}
                </div>
              ) : null}
              <CheckoutForm
                store={store}
                lines={lines}
                totalCents={totalCents}
                isPending={isPending}
                serverError={error}
                onSubmit={handleSubmit}
                onUpdateItemNote={(lineId, note) => {
                  updateNote(lineId, note);
                  if (error) reset();
                }}
              />
            </div>
            <aside className="order-first lg:order-last">
              <div className="rounded-2xl border border-[#D6C3AE] bg-[#F6EFE6] p-4 shadow-sm">
                <h2 className="text-base font-bold">Resumen</h2>
                <ul className="mt-3 flex flex-col gap-2 text-sm">
                  {lines.map((line) => (
                    <li key={line.lineId} className="flex items-start justify-between gap-2">
                      <span>
                        {line.quantity} × {line.productName}
                      </span>
                      <span className="shrink-0 font-semibold">
                        {formatBs(line.unitPriceCents * line.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="mt-3 flex items-center justify-between border-t border-[var(--nuna-border)] pt-3 text-base font-bold">
                  <span>{COPY.cart.subtotal}</span>
                  <span>{formatBs(totalCents)}</span>
                </div>
                <p className="mt-3 text-xs text-stone-600">
                  {store.deliveryEnabled ? COPY.store.deliveryAvailable : COPY.store.pickupOnly} ·{' '}
                  {store.hoursSummary ?? COPY.store.hoursValue}
                </p>
              </div>
            </aside>
          </div>
        )}
      </main>
    </div>
  );
}
