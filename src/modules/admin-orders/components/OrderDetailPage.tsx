'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Clock, MessageCircle } from 'lucide-react';
import { ApiError } from '@/lib/api/client';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { COPY } from '@/lib/copy/es-BO';
import { formatBs } from '@/lib/domain/money';
import { toWhatsAppDigits } from '@/lib/domain/normalizers';
import { formatLocalDateTime } from '@/lib/domain/time';
import {
  useAdminOrder,
  useUpdateAdminOrderPayment,
  useUpdateAdminOrderPickupTime,
  useUpdateAdminOrderStatus,
} from '../admin-orders.hooks';
import { adminErrorMessage } from '../error-message';
import { CancelOrderDialog } from './CancelOrderDialog';
import { PaymentToggle } from './PaymentToggle';
import { PickupTimeControl } from './PickupTimeControl';
import { ProofViewer } from './ProofViewer';
import { StatusActions } from './StatusActions';

export function OrderDetailPage({ orderId }: { orderId: string }) {
  const query = useAdminOrder(orderId);
  const statusMutation = useUpdateAdminOrderStatus();
  const paymentMutation = useUpdateAdminOrderPayment();
  const pickupTimeMutation = useUpdateAdminOrderPickupTime();
  const [actionError, setActionError] = useState<string | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);

  const order = query.data;
  const isNotFound = query.error instanceof ApiError && query.error.status === 404;

  const handleAdvance = async (toStatus: 'PREPARING' | 'READY' | 'COMPLETED') => {
    if (!order) return;
    setActionError(null);
    try {
      await statusMutation.mutateAsync({ orderId: order.id, toStatus });
    } catch (error) {
      setActionError(adminErrorMessage(error));
    }
  };

  const handleCancelConfirm = async (reason: string) => {
    if (!order) return;
    setCancelError(null);
    setActionError(null);
    try {
      await statusMutation.mutateAsync({ orderId: order.id, toStatus: 'CANCELLED', reason });
      setCancelOpen(false);
    } catch (error) {
      setCancelError(adminErrorMessage(error));
    }
  };

  const handleTogglePayment = async (next: 'PAID' | 'UNPAID') => {
    if (!order) return;
    setActionError(null);
    try {
      await paymentMutation.mutateAsync({ orderId: order.id, paymentStatus: next });
    } catch (error) {
      setActionError(adminErrorMessage(error));
    }
  };

  const handleUpdatePickupTime = async (pickupTime: string): Promise<string | null> => {
    if (!order) return 'No se pudo actualizar la hora de recojo.';
    try {
      await pickupTimeMutation.mutateAsync({ orderId: order.id, pickupTime });
      return null;
    } catch (error) {
      return adminErrorMessage(error);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <Link
        href="/admin/orders"
        className="inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-[var(--nuna-caramel-dark)] underline underline-offset-2"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Volver al tablero de pedidos
      </Link>

      {query.isLoading ? (
        <div className="flex flex-col gap-4" aria-busy="true">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      ) : isNotFound ? (
        <EmptyState
          title="Pedido no encontrado"
          description="El pedido no existe o el enlace no es válido."
        />
      ) : !order ? (
        <ErrorState
          message="No pudimos cargar el detalle del pedido."
          onRetry={() => void query.refetch()}
        />
      ) : (
        <>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-stone-600">
                Detalle de pedido
              </p>
              <h1 className="text-2xl font-black tracking-tight">{order.orderNumber}</h1>
              <div className="mt-2 flex flex-wrap items-center gap-2" aria-live="polite">
                <StatusBadge kind="order" value={order.status} />
                <StatusBadge kind="paymentMethod" value={order.paymentMethod} />
                <StatusBadge kind="payment" value={order.paymentStatus} />
              </div>
            </div>
            <div className="text-right text-xs text-stone-600">
              <p>Creado: {formatLocalDateTime(order.createdAt)}</p>
              <p>Actualizado: {formatLocalDateTime(order.updatedAt)}</p>
              <p className="font-semibold">Total: {formatBs(order.totalCents)}</p>
            </div>
          </div>

          {query.isError ? (
            <div role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              No pudimos actualizar el pedido. Mostrando la última información disponible.
            </div>
          ) : null}

          {actionError ? (
            <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
              {actionError}
            </div>
          ) : null}

          <div className="grid gap-4 lg:grid-cols-2">
            <section className="rounded-2xl border border-[var(--nuna-border)] bg-white p-4 shadow-sm">
              <h2 className="text-base font-bold">Cliente y entrega</h2>
              <p className="mt-2 text-sm font-semibold">{order.customerName}</p>
              <a
                href={`https://wa.me/${toWhatsAppDigits(order.customerPhone)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 inline-flex items-center gap-1 text-sm font-semibold text-[var(--nuna-caramel-dark)] underline underline-offset-2"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                {order.customerPhone}
              </a>
              <p className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                <Badge tone="info">{COPY.statuses.fulfillment[order.fulfillmentType]}</Badge>
                {order.fulfillmentType === 'DELIVERY' ? (
                  <span>{COPY.checkout.deliveryReference}: {order.deliveryReference}</span>
                ) : null}
              </p>
              <PickupTimeControl
                fulfillmentType={order.fulfillmentType}
                pickupTime={order.pickupTime}
                onSave={handleUpdatePickupTime}
              />
              {order.notes ? (
                <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-950">
                  <span className="font-bold">Nota del pedido:</span> {order.notes}
                </p>
              ) : null}
            </section>

            <section className="rounded-2xl border border-[var(--nuna-border)] bg-white p-4 shadow-sm">
              <h2 className="text-base font-bold">Pago</h2>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <StatusBadge kind="paymentMethod" value={order.paymentMethod} />
                <StatusBadge kind="payment" value={order.paymentStatus} />
              </div>
              <div className="mt-3">
                <ProofViewer
                  hasPaymentProof={order.hasPaymentProof}
                  paymentProofUrl={order.paymentProofUrl}
                  paymentProofMimeType={order.paymentProofMimeType}
                  showPreview
                />
              </div>
              {order.paymentProofUploadedAt ? (
                <p className="mt-2 text-xs text-stone-600">
                  Comprobante subido: {formatLocalDateTime(order.paymentProofUploadedAt)}
                </p>
              ) : null}
              <div className="mt-3">
                <PaymentToggle
                  paymentStatus={order.paymentStatus}
                  orderStatus={order.status}
                  isPending={paymentMutation.isPending}
                  onToggle={(next) => void handleTogglePayment(next)}
                />
              </div>
            </section>
          </div>

          <section className="rounded-2xl border border-[var(--nuna-border)] bg-white p-4 shadow-sm">
            <h2 className="text-base font-bold">Productos</h2>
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
            <div className="mt-3 flex items-center justify-between border-t border-[var(--nuna-border)] pt-3 text-base font-bold">
              <span>Total</span>
              <span>{formatBs(order.totalCents)}</span>
            </div>
          </section>

          <section className="rounded-2xl border border-[var(--nuna-border)] bg-white p-4 shadow-sm">
            <h2 className="flex items-center gap-2 text-base font-bold">
              <Clock className="h-4 w-4" aria-hidden="true" />
              Historial de estados
            </h2>
            <ol className="mt-3 flex flex-col gap-3">
              {order.statusEvents.map((event) => (
                <li key={event.id} className="rounded-xl bg-stone-50 p-3 text-sm">
                  <p className="font-semibold">
                    {event.fromStatus ? `${COPY.statuses.order[event.fromStatus]} → ` : ''}
                    {COPY.statuses.order[event.toStatus]}
                  </p>
                  <p className="mt-0.5 text-xs text-stone-600">
                    {formatLocalDateTime(event.createdAt)} ·{' '}
                    {event.changedByEmail ?? 'Sistema'}
                  </p>
                  {event.reason ? (
                    <p className="mt-1 text-xs text-red-800">Motivo: {event.reason}</p>
                  ) : null}
                </li>
              ))}
            </ol>
          </section>

          <section className="rounded-2xl border border-[var(--nuna-border)] bg-white p-4 shadow-sm">
            <h2 className="mb-3 text-base font-bold">Acciones disponibles</h2>
            <div className="flex flex-wrap items-center gap-2">
              <StatusActions
                status={order.status}
                isPending={statusMutation.isPending}
                onAdvance={(toStatus) => void handleAdvance(toStatus)}
                onCancelRequest={() => {
                  setCancelError(null);
                  setCancelOpen(true);
                }}
              />
              {order.status === 'COMPLETED' || order.status === 'CANCELLED' ? (
                <span className="text-xs text-stone-600">
                  El pedido está en un estado final para el flujo de preparación.
                </span>
              ) : null}
            </div>
          </section>

          <CancelOrderDialog
            open={cancelOpen}
            orderNumber={order.orderNumber}
            pending={statusMutation.isPending}
            error={cancelError}
            onClose={() => {
              if (!statusMutation.isPending) {
                setCancelOpen(false);
                setCancelError(null);
              }
            }}
            onConfirm={(reason) => void handleCancelConfirm(reason)}
          />
        </>
      )}
    </div>
  );
}
