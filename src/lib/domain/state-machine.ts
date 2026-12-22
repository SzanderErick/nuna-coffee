import { AppError } from './errors';
import type { OrderStatus, PaymentStatus } from '@/lib/supabase/types';

export const ACTIVE_ORDER_STATUSES: OrderStatus[] = ['RECEIVED', 'PREPARING', 'READY'];
export const TERMINAL_ORDER_STATUSES: OrderStatus[] = ['COMPLETED', 'CANCELLED'];

export const ALLOWED_ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  RECEIVED: ['PREPARING', 'CANCELLED'],
  PREPARING: ['READY', 'CANCELLED'],
  READY: ['COMPLETED', 'CANCELLED'],
  COMPLETED: [],
  CANCELLED: [],
};

export function canTransitionOrderStatus(from: OrderStatus, to: OrderStatus): boolean {
  return ALLOWED_ORDER_TRANSITIONS[from].includes(to);
}

export interface ValidatedTransition {
  fromStatus: OrderStatus;
  toStatus: OrderStatus;
  reason: string | null;
}

/**
 * Validates an admin transition request against the state machine and
 * cancellation reason rules (contracts/order-lifecycle.md).
 */
export function validateOrderTransition(
  fromStatus: OrderStatus,
  toStatus: OrderStatus,
  rawReason: string | null | undefined,
): ValidatedTransition {
  const reason = typeof rawReason === 'string' ? rawReason.trim() : null;

  if (toStatus === 'CANCELLED') {
    if (!reason || reason.length < 1 || reason.length > 200) {
      throw new AppError('VALIDATION_ERROR', undefined, {
        fieldErrors: { reason: ['Indica el motivo de cancelación (1 a 200 caracteres).'] },
      });
    }
  } else if (reason !== null && reason.length > 0) {
    throw new AppError('VALIDATION_ERROR', undefined, {
      fieldErrors: { reason: ['Solo los pedidos cancelados llevan motivo.'] },
    });
  }

  if (!canTransitionOrderStatus(fromStatus, toStatus)) {
    throw new AppError('INVALID_TRANSITION', undefined, {
      details: { currentStatus: fromStatus, requestedStatus: toStatus },
    });
  }

  return {
    fromStatus,
    toStatus,
    reason: toStatus === 'CANCELLED' ? reason : null,
  };
}

export function validatePaymentStatusChange(
  orderStatus: OrderStatus,
  currentPaymentStatus: PaymentStatus,
  nextPaymentStatus: PaymentStatus,
): boolean {
  if (orderStatus === 'CANCELLED') {
    throw new AppError('ORDER_CANCELLED');
  }
  // Returns true when an update is needed (idempotent same-values are a no-op).
  return currentPaymentStatus !== nextPaymentStatus;
}

/**
 * Deletable history orders: COMPLETED + PAID, or any CANCELLED order.
 * Active orders (RECEIVED, PREPARING, READY) are always protected.
 */
export function isOrderHistoryDeletable(
  orderStatus: OrderStatus,
  paymentStatus: PaymentStatus,
): boolean {
  return orderStatus === 'CANCELLED' || (orderStatus === 'COMPLETED' && paymentStatus === 'PAID');
}

export function assertOrderHistoryDeletable(
  orderStatus: OrderStatus,
  paymentStatus: PaymentStatus,
): void {
  if (!isOrderHistoryDeletable(orderStatus, paymentStatus)) {
    throw new AppError('ORDER_NOT_DELETABLE');
  }
}
