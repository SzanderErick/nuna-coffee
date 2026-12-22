'use client';

import { Button } from '@/components/ui/Button';
import type { OrderStatus, PaymentStatus } from '@/lib/supabase/types';

export function PaymentToggle({
  paymentStatus,
  orderStatus,
  isPending,
  onToggle,
}: {
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  isPending: boolean;
  onToggle: (next: 'PAID' | 'UNPAID') => void;
}) {
  if (orderStatus === 'CANCELLED') return null;
  const isPaid = paymentStatus === 'PAID';
  return (
    <Button
      size="sm"
      variant="secondary"
      disabled={isPending}
      onClick={() => onToggle(isPaid ? 'UNPAID' : 'PAID')}
    >
      {isPaid ? 'Marcar como no pagado' : 'Marcar como pagado'}
    </Button>
  );
}
