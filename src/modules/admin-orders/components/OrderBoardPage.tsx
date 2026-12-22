'use client';

import { useEffect, useRef, useState } from 'react';
import { RefreshCw, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { PollingNotice } from '@/components/ui/PollingNotice';
import { Skeleton } from '@/components/ui/Skeleton';
import {
  useAdminOrders,
  useCleanupAdminOrderHistory,
  useDeleteAdminOrder,
  useUpdateAdminOrderPayment,
  useUpdateAdminOrderPickupTime,
  useUpdateAdminOrderStatus,
} from '../admin-orders.hooks';
import type { AdminOrderSummary } from '../admin-orders.types';
import { adminErrorMessage } from '../error-message';
import { CancelOrderDialog } from './CancelOrderDialog';
import { DeleteOrderHistoryDialog, type DeleteHistoryMode } from './DeleteOrderHistoryDialog';
import { OrderCard } from './OrderCard';

type StatusTab = 'ALL' | 'RECEIVED' | 'PREPARING' | 'READY';

const TABS: Array<{ id: StatusTab; label: string }> = [
  { id: 'ALL', label: 'Todos' },
  { id: 'RECEIVED', label: 'Recibidos' },
  { id: 'PREPARING', label: 'En preparación' },
  { id: 'READY', label: 'Listos' },
];

export function OrderBoardPage() {
  const [tab, setTab] = useState<StatusTab>('ALL');
  const [historyLimit, setHistoryLimit] = useState(10);
  const [actionError, setActionError] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<AdminOrderSummary | null>(null);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminOrderSummary | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [cleanupOpen, setCleanupOpen] = useState(false);
  const [cleanupError, setCleanupError] = useState<string | null>(null);
  const [historyNotice, setHistoryNotice] = useState<string | null>(null);
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const activeQuery = useAdminOrders({ view: 'active' });
  const historyQuery = useAdminOrders({ view: 'history', limit: historyLimit, offset: 0 });
  const statusMutation = useUpdateAdminOrderStatus();
  const paymentMutation = useUpdateAdminOrderPayment();
  const deleteMutation = useDeleteAdminOrder();
  const cleanupMutation = useCleanupAdminOrderHistory();
  const pickupTimeMutation = useUpdateAdminOrderPickupTime();

  useEffect(() => {
    return () => {
      if (noticeTimer.current) clearTimeout(noticeTimer.current);
    };
  }, []);

  const showHistoryNotice = (message: string) => {
    setHistoryNotice(message);
    if (noticeTimer.current) clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setHistoryNotice(null), 6000);
  };

  const handleDeleteHistoryConfirm = async () => {
    if (!deleteTarget) return;
    setDeleteError(null);
    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      const orderNumber = deleteTarget.orderNumber;
      setDeleteTarget(null);
      showHistoryNotice(`Pedido ${orderNumber} eliminado del historial.`);
    } catch (error) {
      setDeleteError(adminErrorMessage(error));
    }
  };

  const handleCleanupHistoryConfirm = async () => {
    setCleanupError(null);
    try {
      const result = await cleanupMutation.mutateAsync();
      setCleanupOpen(false);
      showHistoryNotice(
        result.deletedCount > 0
          ? `Historial limpiado: ${result.deletedCount} pedido(s) eliminado(s).`
          : 'No hay pedidos completados/pagados ni cancelados para limpiar.',
      );
    } catch (error) {
      setCleanupError(adminErrorMessage(error));
    }
  };

  const deleteDialogMode: DeleteHistoryMode = cleanupOpen ? 'all' : 'single';
  const deleteDialogOpen = cleanupOpen || deleteTarget !== null;
  const deleteDialogPending = deleteMutation.isPending || cleanupMutation.isPending;
  const deleteDialogError = cleanupOpen ? cleanupError : deleteError;
  const closeDeleteDialog = () => {
    if (deleteDialogPending) return;
    setDeleteTarget(null);
    setCleanupOpen(false);
    setDeleteError(null);
    setCleanupError(null);
  };

  const activeOrders = activeQuery.data?.orders ?? [];
  const historyOrders = historyQuery.data?.orders ?? [];
  const filteredActive =
    tab === 'ALL' ? activeOrders : activeOrders.filter((order) => order.status === tab);

  const counts: Record<StatusTab, number> = {
    ALL: activeOrders.length,
    RECEIVED: activeOrders.filter((order) => order.status === 'RECEIVED').length,
    PREPARING: activeOrders.filter((order) => order.status === 'PREPARING').length,
    READY: activeOrders.filter((order) => order.status === 'READY').length,
  };

  const pendingOrderId = statusMutation.isPending
    ? statusMutation.variables?.orderId
    : paymentMutation.isPending
      ? paymentMutation.variables?.orderId
      : pickupTimeMutation.isPending
        ? pickupTimeMutation.variables?.orderId
        : null;

  const handleUpdatePickupTime = async (
    order: AdminOrderSummary,
    pickupTime: string,
  ): Promise<string | null> => {
    setActionError(null);
    try {
      await pickupTimeMutation.mutateAsync({ orderId: order.id, pickupTime });
      return null;
    } catch (error) {
      return adminErrorMessage(error);
    }
  };

  const refreshAll = () => {
    void activeQuery.refetch();
    void historyQuery.refetch();
  };

  const handleAdvance = async (
    order: AdminOrderSummary,
    toStatus: 'PREPARING' | 'READY' | 'COMPLETED',
  ) => {
    setActionError(null);
    try {
      await statusMutation.mutateAsync({ orderId: order.id, toStatus });
    } catch (error) {
      setActionError(adminErrorMessage(error));
    }
  };

  const handleCancelConfirm = async (reason: string) => {
    if (!cancelTarget) return;
    setCancelError(null);
    setActionError(null);
    try {
      await statusMutation.mutateAsync({
        orderId: cancelTarget.id,
        toStatus: 'CANCELLED',
        reason,
      });
      setCancelTarget(null);
    } catch (error) {
      setCancelError(adminErrorMessage(error));
    }
  };

  const handleTogglePayment = async (order: AdminOrderSummary, next: 'PAID' | 'UNPAID') => {
    setActionError(null);
    try {
      await paymentMutation.mutateAsync({ orderId: order.id, paymentStatus: next });
    } catch (error) {
      setActionError(adminErrorMessage(error));
    }
  };

  const hasConnectionIssue = (activeQuery.isError || historyQuery.isError) && activeQuery.data;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black tracking-tight">Panel de pedidos</h1>
          <p className="text-sm text-stone-600">
            Se actualiza automáticamente cada 5 segundos mientras la pestaña está visible.
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={refreshAll}>
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Actualizar
        </Button>
      </div>

      {hasConnectionIssue ? (
        <PollingNotice
          message="No pudimos actualizar todos los pedidos. Mostrando la última información disponible."
          onRetry={refreshAll}
        />
      ) : null}

      {actionError ? (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
          <span>{actionError}</span>
          <button
            type="button"
            onClick={() => setActionError(null)}
            className="text-xs font-bold underline underline-offset-2"
          >
            Cerrar
          </button>
        </div>
      ) : null}

      {historyNotice ? (
        <p
          role="status"
          aria-live="polite"
          className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-900"
        >
          {historyNotice}
        </p>
      ) : null}

      <section aria-labelledby="active-orders-title">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 id="active-orders-title" className="text-lg font-bold">
            Pedidos activos
          </h2>
          <div role="group" aria-label="Filtrar pedidos activos" className="flex flex-wrap gap-1.5">
            {TABS.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={tab === item.id}
                onClick={() => setTab(item.id)}
                className={`rounded-full border px-3 py-1.5 text-xs font-bold ${
                  tab === item.id
                    ? 'border-[var(--nuna-espresso)] bg-[var(--nuna-espresso)] text-white'
                    : 'border-[var(--nuna-border)] bg-white text-[var(--nuna-espresso)] hover:bg-stone-100'
                }`}
              >
                {item.label} ({counts[item.id]})
              </button>
            ))}
          </div>
        </div>

        {activeQuery.isLoading ? (
          <div className="grid gap-4 lg:grid-cols-2" aria-busy="true">
            <Skeleton className="h-72 w-full" />
            <Skeleton className="h-72 w-full" />
          </div>
        ) : activeQuery.isError && !activeQuery.data ? (
          <ErrorState
            message="No pudimos cargar los pedidos activos."
            onRetry={() => void activeQuery.refetch()}
          />
        ) : filteredActive.length === 0 ? (
          <EmptyState
            title="No hay pedidos en esta vista"
            description="Los pedidos nuevos aparecerán aquí automáticamente."
          />
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {filteredActive.map((order) => (
              <OrderCard
                key={order.id}
                order={order}
                isPending={pendingOrderId === order.id}
                onAdvance={(target, toStatus) => void handleAdvance(target, toStatus)}
                onCancelRequest={(target) => {
                  setCancelError(null);
                  setCancelTarget(target);
                }}
                onTogglePayment={(target, next) => void handleTogglePayment(target, next)}
                onUpdatePickupTime={handleUpdatePickupTime}
              />
            ))}
          </div>
        )}
      </section>

      <section aria-labelledby="history-title">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 id="history-title" className="text-lg font-bold">
            Historial de hoy{' '}
            {historyQuery.data?.businessDate ? `(${historyQuery.data.businessDate})` : ''}
          </h2>
          <Button
            variant="danger"
            size="sm"
            disabled={cleanupMutation.isPending || historyQuery.isLoading}
            onClick={() => {
              setCleanupError(null);
              setCleanupOpen(true);
            }}
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Vaciar historial completado
          </Button>
        </div>
        {historyQuery.isLoading && !historyQuery.data ? (
          <Skeleton className="h-32 w-full" />
        ) : historyOrders.length === 0 ? (
          <EmptyState title="Aún no hay pedidos completados o cancelados hoy." />
        ) : (
          <div className="flex flex-col gap-3">
            {historyOrders.map((order) => (
              <OrderCard
                key={order.id}
                order={order}
                isPending={pendingOrderId === order.id}
                onAdvance={(target, toStatus) => void handleAdvance(target, toStatus)}
                onCancelRequest={(target) => {
                  setCancelError(null);
                  setCancelTarget(target);
                }}
                onTogglePayment={(target, next) => void handleTogglePayment(target, next)}
                onUpdatePickupTime={handleUpdatePickupTime}
                onDeleteHistory={(target) => {
                  setDeleteError(null);
                  setDeleteTarget(target);
                }}
              />
            ))}
            {historyQuery.data && historyQuery.data.total > historyOrders.length ? (
              <Button
                variant="secondary"
                onClick={() => setHistoryLimit((limit) => limit + 10)}
              >
                Cargar más pedidos
              </Button>
            ) : null}
          </div>
        )}
      </section>

      <CancelOrderDialog
        open={cancelTarget !== null}
        orderNumber={cancelTarget?.orderNumber ?? null}
        pending={statusMutation.isPending}
        error={cancelError}
        onClose={() => {
          if (!statusMutation.isPending) {
            setCancelTarget(null);
            setCancelError(null);
          }
        }}
        onConfirm={(reason) => void handleCancelConfirm(reason)}
      />

      <DeleteOrderHistoryDialog
        open={deleteDialogOpen}
        mode={deleteDialogMode}
        orderNumber={deleteTarget?.orderNumber ?? null}
        pending={deleteDialogPending}
        error={deleteDialogError}
        onClose={closeDeleteDialog}
        onConfirm={() =>
          void (cleanupOpen ? handleCleanupHistoryConfirm() : handleDeleteHistoryConfirm())
        }
      />
    </div>
  );
}
