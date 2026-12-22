'use client';

import { AlertTriangle, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Dialog, DialogContent } from '@/components/ui/Dialog';

export type DeleteHistoryMode = 'single' | 'all';

export function DeleteOrderHistoryDialog({
  open,
  mode,
  orderNumber,
  pending,
  error,
  onClose,
  onConfirm,
}: {
  open: boolean;
  mode: DeleteHistoryMode;
  orderNumber: string | null;
  pending: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const isAll = mode === 'all';
  const title = isAll
    ? '¿Estás seguro de eliminar todo el historial completado?'
    : '¿Estás seguro de eliminar este pedido del historial?';
  const message = isAll
    ? 'Se borrarán todos los pedidos completados y pagados y los pedidos cancelados junto con sus comprobantes de pago para liberar espacio. Esta acción no se puede deshacer.'
    : 'Se borrarán el pedido y su comprobante de pago para liberar espacio. Esta acción no se puede deshacer.';

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? undefined : onClose())}>
      <DialogContent title={title} className="border-2 border-red-300">
        <div className="flex flex-col gap-4">
          {orderNumber && !isAll ? (
            <p className="text-sm font-semibold text-stone-700">Pedido: {orderNumber}</p>
          ) : null}

          <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-900">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-700" aria-hidden="true" />
            <p className="font-medium">{message}</p>
          </div>

          {error ? (
            <p role="alert" className="rounded-lg border border-red-300 bg-red-100 px-3 py-2 text-sm font-medium text-red-950">
              {error}
            </p>
          ) : null}

          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="secondary" onClick={onClose} disabled={pending}>
              Cancelar
            </Button>
            <Button variant="danger" onClick={onConfirm} disabled={pending}>
              {pending ? (
                'Eliminando…'
              ) : (
                <>
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  Sí, eliminar definitivamente
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
