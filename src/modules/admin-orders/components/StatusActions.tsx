'use client';

import { Button } from '@/components/ui/Button';
import type { OrderStatus } from '@/lib/supabase/types';

const NEXT_ACTIONS: Partial<
  Record<OrderStatus, { toStatus: 'PREPARING' | 'READY' | 'COMPLETED'; label: string }>
> = {
  RECEIVED: { toStatus: 'PREPARING', label: 'Iniciar preparación' },
  PREPARING: { toStatus: 'READY', label: 'Marcar listo' },
  READY: { toStatus: 'COMPLETED', label: 'Completar' },
};

export function StatusActions({
  status,
  isPending,
  onAdvance,
  onCancelRequest,
}: {
  status: OrderStatus;
  isPending: boolean;
  onAdvance: (toStatus: 'PREPARING' | 'READY' | 'COMPLETED') => void;
  onCancelRequest: () => void;
}) {
  const next = NEXT_ACTIONS[status];
  const canCancel = status === 'RECEIVED' || status === 'PREPARING' || status === 'READY';
  if (!next && !canCancel) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {next ? (
        <Button
          size="sm"
          disabled={isPending}
          onClick={() => onAdvance(next.toStatus)}
        >
          {next.label}
        </Button>
      ) : null}
      {canCancel ? (
        <Button size="sm" variant="secondary" disabled={isPending} onClick={onCancelRequest}>
          Cancelar pedido
        </Button>
      ) : null}
    </div>
  );
}
