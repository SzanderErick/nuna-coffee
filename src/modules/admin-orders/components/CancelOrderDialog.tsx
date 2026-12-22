'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Dialog, DialogContent } from '@/components/ui/Dialog';
import { Field, inputClasses } from '@/components/ui/Field';

export function CancelOrderDialog({
  open,
  orderNumber,
  pending,
  error,
  onClose,
  onConfirm,
}: {
  open: boolean;
  orderNumber: string | null;
  pending: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}) {
  const [reason, setReason] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setReason('');
      setLocalError(null);
    }
  }, [open]);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = reason.trim();
    if (trimmed.length < 1 || trimmed.length > 200) {
      setLocalError('Indica el motivo de cancelación (1 a 200 caracteres).');
      return;
    }
    setLocalError(null);
    onConfirm(trimmed);
  };

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? undefined : onClose())}>
      <DialogContent
        title={orderNumber ? `Cancelar pedido ${orderNumber}` : 'Cancelar pedido'}
        description="El cliente verá el pedido como cancelado con el motivo indicado. Esta acción no se puede deshacer."
      >
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {error ? (
            <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-900">
              {error}
            </p>
          ) : null}
          <Field label="Motivo de cancelación" htmlFor="cancel-reason" error={localError ?? undefined} required>
            <textarea
              id="cancel-reason"
              rows={3}
              maxLength={200}
              className={inputClasses}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Ej. Sin insumos, pedido duplicado…"
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={onClose} disabled={pending}>
              Volver
            </Button>
            <Button type="submit" variant="danger" disabled={pending}>
              {pending ? 'Cancelando…' : 'Confirmar cancelación'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
