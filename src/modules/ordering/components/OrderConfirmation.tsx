'use client';

import Link from 'next/link';
import { CheckCircle2, Copy, ExternalLink } from 'lucide-react';
import { useState } from 'react';
import { COPY } from '@/lib/copy/es-BO';
import { formatBs } from '@/lib/domain/money';
import { Badge } from '@/components/ui/Badge';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { StoreHeader } from '@/modules/catalog/components/StoreHeader';
import type { OrderCreatedResponse } from '../ordering.types';
import { WhatsAppButton } from './WhatsAppButton';

export function OrderConfirmation({ order }: { order: OrderCreatedResponse }) {
  const [copied, setCopied] = useState<'idle' | 'copied' | 'failed'>('idle');
  const trackingUrl =
    typeof window !== 'undefined' && order.trackingUrl.startsWith('/')
      ? `${window.location.origin}${order.trackingUrl}`
      : order.trackingUrl;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(trackingUrl);
      setCopied('copied');
    } catch {
      setCopied('failed');
    }
  };

  return (
    <div className="min-h-dvh">
      <StoreHeader />
      <main id="contenido" className="mx-auto max-w-2xl px-4 py-6">
        <section className="rounded-2xl border border-[#D6C3AE] bg-[#F6EFE6] p-5 shadow-sm sm:p-6">
          <div className="flex items-center gap-2 text-green-800">
            <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
            <h1 className="text-2xl font-black tracking-tight">{COPY.confirmation.title}</h1>
          </div>

          <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
            <div className="rounded-xl bg-[#E6D8C7]/55 p-3">
              <dt className="text-xs font-semibold uppercase tracking-wide text-stone-600">
                {COPY.confirmation.orderNumber}
              </dt>
              <dd className="mt-0.5 text-lg font-black">{order.orderNumber}</dd>
            </div>
            <div className="rounded-xl bg-[#E6D8C7]/55 p-3">
              <dt className="text-xs font-semibold uppercase tracking-wide text-stone-600">
                {COPY.confirmation.total}
              </dt>
              <dd className="mt-0.5 text-lg font-black">{formatBs(order.totalCents)}</dd>
            </div>
            <div className="rounded-xl bg-[#E6D8C7]/55 p-3">
              <dt className="text-xs font-semibold uppercase tracking-wide text-stone-600">
                {COPY.confirmation.status}
              </dt>
              <dd className="mt-1">
                <StatusBadge kind="order" value={order.status} />
              </dd>
            </div>
            <div className="rounded-xl bg-[#E6D8C7]/55 p-3">
              <dt className="text-xs font-semibold uppercase tracking-wide text-stone-600">
                {COPY.confirmation.payment}
              </dt>
              <dd className="mt-1 flex flex-wrap gap-1.5">
                <StatusBadge kind="payment" value={order.paymentStatus} />
                <StatusBadge kind="paymentMethod" value={order.paymentMethod} />
              </dd>
            </div>
            <div className="rounded-xl bg-[#E6D8C7]/55 p-3 sm:col-span-2">
              <dt className="text-xs font-semibold uppercase tracking-wide text-stone-600">
                {COPY.confirmation.fulfillment}
              </dt>
              <dd className="mt-1 flex flex-wrap items-center gap-2 font-medium">
                <Badge tone="info">{COPY.statuses.fulfillment[order.fulfillmentType]}</Badge>
                {order.fulfillmentType === 'PICKUP' ? (
                  <span>{COPY.checkout.pickupTime}: {order.pickupTime}</span>
                ) : (
                  <span>{COPY.checkout.deliveryReference}: {order.deliveryReference}</span>
                )}
              </dd>
            </div>
          </dl>

          <div className="mt-5">
            <h2 className="text-base font-bold">Tu pedido</h2>
            <ul className="mt-2 divide-y divide-[var(--nuna-border)] rounded-xl border border-[var(--nuna-border)]">
              {order.items.map((item) => (
                <li key={item.id} className="p-3 text-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold">
                        {item.quantity} × {item.productName}
                      </p>
                      {item.options.length > 0 ? (
                        <p className="mt-0.5 text-xs text-stone-600">
                          {item.options.map((option) => option.optionName).join(' · ')}
                        </p>
                      ) : null}
                      {item.notes ? (
                        <p className="mt-0.5 text-xs italic text-stone-600">Nota: {item.notes}</p>
                      ) : null}
                    </div>
                    <p className="shrink-0 font-semibold">{formatBs(item.lineTotalCents)}</p>
                  </div>
                </li>
              ))}
            </ul>
            {order.notes ? (
              <p className="mt-2 text-sm text-stone-700">
                <span className="font-semibold">Notas:</span> {order.notes}
              </p>
            ) : null}
          </div>

          <div className="mt-5 rounded-xl border border-[var(--nuna-border)] bg-[#E6D8C7]/55 p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-stone-600">
              {COPY.confirmation.trackingLink}
            </p>
            <p className="mt-1 break-all text-sm font-medium">{trackingUrl}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void copyLink()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--nuna-border)] bg-[#EFE6DA] px-3 py-1.5 text-xs font-semibold hover:bg-[#E6D8C7]"
              >
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                {copied === 'copied' ? COPY.confirmation.copied : COPY.confirmation.copyLink}
              </button>
              <Link
                href={order.trackingUrl}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--nuna-caramel-dark)] underline underline-offset-2"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                {COPY.confirmation.viewTracking}
              </Link>
            </div>
            <p role="status" aria-live="polite" className="mt-2 text-xs text-stone-600">
              {copied === 'failed' ? COPY.confirmation.copyFallback : ''}
            </p>
          </div>

          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <WhatsAppButton whatsappUrl={order.whatsappUrl} paymentMethod={order.paymentMethod} />
            <Link
              href="/"
              className="inline-flex items-center justify-center rounded-lg border border-[var(--nuna-border)] bg-[#EFE6DA] px-4 py-3 text-sm font-semibold hover:bg-[#E6D8C7]"
            >
              {COPY.confirmation.backToMenu}
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
