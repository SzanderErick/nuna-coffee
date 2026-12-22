'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Copy, MessageCircle, RefreshCw } from 'lucide-react';
import { ApiError } from '@/lib/api/client';
import { COPY } from '@/lib/copy/es-BO';
import { formatLocalDateTime } from '@/lib/domain/time';
import { buildTrackingWhatsAppUrl } from '@/lib/domain/whatsapp';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { PollingNotice } from '@/components/ui/PollingNotice';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { StoreHeader } from '@/modules/catalog/components/StoreHeader';
import { useOrderTracking } from '../tracking.hooks';
import { OrderSummaryCard } from './OrderSummaryCard';
import { StatusTimeline } from './StatusTimeline';

export function TrackingPage({ trackingToken }: { trackingToken: string }) {
  const query = useOrderTracking(trackingToken);
  const { data: order, error, isLoading, isFetching, isError, refetch } = query;
  const [copied, setCopied] = useState<'idle' | 'copied' | 'failed'>('idle');

  const isNotFound = error instanceof ApiError && error.status === 404;
  const isTerminal = Boolean(order && (order.status === 'COMPLETED' || order.status === 'CANCELLED'));
  const trackingUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/order/${trackingToken}`
      : `/order/${trackingToken}`;
  const trackingWhatsappUrl = order
    ? buildTrackingWhatsAppUrl(order.storeWhatsappNumber, {
        customerName: order.customerName,
        orderNumber: order.orderNumber,
        totalCents: order.totalCents,
        fulfillmentType: order.fulfillmentType,
        paymentMethod: order.paymentMethod,
        paymentStatus: order.paymentStatus,
        trackingUrl,
      })
    : null;

  const copyTrackingLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied('copied');
    } catch {
      setCopied('failed');
    }
  };

  return (
    <div className="min-h-dvh">
      <StoreHeader />
      <main id="contenido" className="mx-auto flex max-w-2xl flex-col gap-4 px-4 py-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-[var(--nuna-caramel-dark)]">
              {COPY.brand}
            </p>
            <h1 className="text-2xl font-black tracking-tight">Seguimiento de pedido</h1>
          </div>
          <Link href="/" className="text-sm font-semibold text-[var(--nuna-caramel-dark)] underline underline-offset-2">
            {COPY.confirmation.backToMenu}
          </Link>
        </div>

        {isLoading ? (
          <div className="flex flex-col gap-4" aria-busy="true" aria-label="Cargando seguimiento">
            <Skeleton className="h-40 w-full" />
            <Skeleton className="h-56 w-full" />
          </div>
        ) : isNotFound ? (
          <EmptyState
            title="Pedido no encontrado"
            description="El enlace de seguimiento no es válido o el pedido ya no está disponible."
            action={
              <Link
                href="/"
                className="inline-flex items-center justify-center rounded-lg bg-[var(--nuna-espresso)] px-4 py-2.5 text-sm font-semibold text-white"
              >
                {COPY.confirmation.backToMenu}
              </Link>
            }
          />
        ) : !order ? (
          <ErrorState
            message="No pudimos cargar el seguimiento de tu pedido."
            onRetry={() => void refetch()}
          />
        ) : (
          <>
            {isError ? (
              <PollingNotice
                message="No pudimos actualizar el estado. Mostrando la última información disponible."
                onRetry={() => void refetch()}
              />
            ) : null}

            <section
              aria-labelledby="current-status-title"
              className="rounded-2xl border border-[var(--nuna-border)] bg-white p-4 shadow-sm sm:p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-stone-600">
                    Estado actual
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-2" aria-live="polite">
                    <StatusBadge kind="order" value={order.status} />
                    {isTerminal ? (
                      <Badge tone="neutral">Seguimiento finalizado</Badge>
                    ) : (
                      <span className="text-xs text-stone-600">
                        Se actualiza automáticamente cada 5 segundos.
                      </span>
                    )}
                  </div>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => void refetch()}
                  disabled={isFetching}
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} aria-hidden="true" />
                  Actualizar
                </Button>
              </div>
              <p className="mt-3 text-xs text-stone-600">
                Última actualización: {formatLocalDateTime(order.updatedAt)}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Button variant="ghost" size="sm" onClick={() => void copyTrackingLink()}>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  {copied === 'copied' ? COPY.confirmation.copied : COPY.confirmation.copyLink}
                </Button>
                <p role="status" aria-live="polite" className="text-xs text-stone-600">
                  {copied === 'failed' ? COPY.confirmation.copyFallback : ''}
                </p>
              </div>
            </section>

            {trackingWhatsappUrl ? (
              <section
                aria-labelledby="tracking-whatsapp-title"
                className="rounded-2xl border border-[var(--nuna-border)] bg-white p-4 shadow-sm sm:p-5"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 id="tracking-whatsapp-title" className="text-base font-bold">
                      ¿Tienes una consulta con tu pedido?
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-stone-600">
                      Usa este botón solo si tienes alguna consulta o inconveniente; todo el estado de
                      tu pedido se actualiza aquí en vivo.
                    </p>
                  </div>
                  <a
                    href={trackingWhatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-[#128C7E] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#0e6b60] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#128C7E]"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    Contactar por WhatsApp
                  </a>
                </div>
              </section>
            ) : null}

            <StatusTimeline events={order.statusEvents} />
            <OrderSummaryCard order={order} />
          </>
        )}
      </main>
    </div>
  );
}
