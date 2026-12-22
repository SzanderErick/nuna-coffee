'use client';

import Link from 'next/link';
import { Clock, MessageCircle, Phone, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { COPY } from '@/lib/copy/es-BO';
import { formatBs } from '@/lib/domain/money';
import { toWhatsAppDigits } from '@/lib/domain/normalizers';
import { useNow } from '@/lib/hooks/useNow';
import type { AdminOrderSummary } from '../admin-orders.types';
import { PaymentToggle } from './PaymentToggle';
import { PickupTimeControl } from './PickupTimeControl';
import { StatusActions } from './StatusActions';

export function OrderCard({
  order,
  isPending,
  onAdvance,
  onCancelRequest,
  onTogglePayment,
  onDeleteHistory,
  onUpdatePickupTime,
}: {
  order: AdminOrderSummary;
  isPending: boolean;
  onAdvance: (order: AdminOrderSummary, toStatus: 'PREPARING' | 'READY' | 'COMPLETED') => void;
  onCancelRequest: (order: AdminOrderSummary) => void;
  onTogglePayment: (order: AdminOrderSummary, next: 'PAID' | 'UNPAID') => void;
  onDeleteHistory?: (order: AdminOrderSummary) => void;
  onUpdatePickupTime?: (order: AdminOrderSummary, pickupTime: string) => Promise<string | null>;
}) {
  const now = useNow(30_000);
  const elapsedMinutes = Math.max(
    0,
    Math.floor((now.getTime() - new Date(order.createdAt).getTime()) / 60_000),
  );
  const isNew = order.status === 'RECEIVED';
  const isDeletableHistory =
    (order.status === 'CANCELLED' ||
      (order.status === 'COMPLETED' && order.paymentStatus === 'PAID')) &&
    Boolean(onDeleteHistory);

  return (
    <article
      aria-labelledby={`order-card-${order.id}`}
      className={`rounded-2xl border-2 bg-white p-4 shadow-sm ${
        isNew ? 'border-amber-400' : 'border-[var(--nuna-border)]'
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h3 id={`order-card-${order.id}`} className="text-lg font-black">
            {order.orderNumber}
          </h3>
          <StatusBadge kind="order" value={order.status} />
          {isNew ? <Badge tone="warning">Nuevo</Badge> : null}
        </div>
        <p className="inline-flex items-center gap-1 text-xs font-semibold text-stone-600">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          Hace {elapsedMinutes} min
        </p>
      </div>

      <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
        <div>
          <p className="font-semibold">{order.customerName}</p>
          <p className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-stone-600">
            <a
              href={`https://wa.me/${toWhatsAppDigits(order.customerPhone)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-[var(--nuna-caramel-dark)] underline underline-offset-2"
            >
              <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
              {order.customerPhone}
            </a>
            <a
              href={`tel:${order.customerPhone}`}
              className="inline-flex items-center gap-1 font-semibold text-stone-700 underline underline-offset-2"
            >
              <Phone className="h-3.5 w-3.5" aria-hidden="true" />
              Llamar
            </a>
          </p>
        </div>
        <div className="sm:text-right">
          <p className="flex flex-wrap items-center gap-2 sm:justify-end">
            <Badge tone="info">{COPY.statuses.fulfillment[order.fulfillmentType]}</Badge>
            <span className="text-xs font-medium text-stone-700">
              {order.fulfillmentType === 'PICKUP'
                ? `${COPY.checkout.pickupTime}: ${order.pickupTime}`
                : `${COPY.checkout.deliveryReference}: ${order.deliveryReference}`}
            </span>
          </p>
          <p className="mt-1 flex flex-wrap items-center gap-2 sm:justify-end">
            <StatusBadge kind="paymentMethod" value={order.paymentMethod} />
            <StatusBadge kind="payment" value={order.paymentStatus} />
          </p>
        </div>
      </div>

      <PickupTimeControl
        fulfillmentType={order.fulfillmentType}
        pickupTime={order.pickupTime}
        onSave={
          onUpdatePickupTime ? (value) => onUpdatePickupTime(order, value) : undefined
        }
      />

      {order.notes ? (
        <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-950">
          <span className="font-bold">Nota del pedido:</span> {order.notes}
        </p>
      ) : null}

      <ul className="mt-3 divide-y divide-[var(--nuna-border)] rounded-xl border border-[var(--nuna-border)] text-sm">
        {order.items.map((item) => (
          <li key={item.id} className="p-2.5">
            <div className="flex items-start justify-between gap-2">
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
              <p className="shrink-0 text-xs font-semibold">{formatBs(item.lineTotalCents)}</p>
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-base font-black">{formatBs(order.totalCents)}</p>
        <div className="flex flex-wrap items-center gap-2">
          {order.hasPaymentProof ? (
            <Link
              href={`/admin/orders/${order.id}`}
              className="text-xs font-bold text-[var(--nuna-caramel-dark)] underline underline-offset-2"
            >
              Ver comprobante
            </Link>
          ) : null}
          <Link
            href={`/admin/orders/${order.id}`}
            className="text-xs font-bold text-stone-700 underline underline-offset-2"
          >
            Ver detalle
          </Link>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--nuna-border)] pt-3">
        <StatusActions
          status={order.status}
          isPending={isPending}
          onAdvance={(toStatus) => onAdvance(order, toStatus)}
          onCancelRequest={() => onCancelRequest(order)}
        />
        <div className="flex flex-wrap items-center gap-2">
          {order.status !== 'CANCELLED' ? (
            <PaymentToggle
              paymentStatus={order.paymentStatus}
              orderStatus={order.status}
              isPending={isPending}
              onToggle={(next) => onTogglePayment(order, next)}
            />
          ) : null}
          {isDeletableHistory && onDeleteHistory ? (
            <button
              type="button"
              disabled={isPending}
              onClick={() => onDeleteHistory(order)}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-bold text-red-700 underline decoration-red-300 underline-offset-2 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Eliminar del historial
            </button>
          ) : null}
        </div>
      </div>
    </article>
  );
}
