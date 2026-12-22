import { describe, expect, it } from 'vitest';
import {
  ALLOWED_ORDER_TRANSITIONS,
  canTransitionOrderStatus,
  validateOrderTransition,
  validatePaymentStatusChange,
} from '@/lib/domain/state-machine';

describe('order state machine', () => {
  it('allows the forward flow and cancellation from active states only', () => {
    expect(ALLOWED_ORDER_TRANSITIONS.RECEIVED).toEqual(['PREPARING', 'CANCELLED']);
    expect(ALLOWED_ORDER_TRANSITIONS.PREPARING).toEqual(['READY', 'CANCELLED']);
    expect(ALLOWED_ORDER_TRANSITIONS.READY).toEqual(['COMPLETED', 'CANCELLED']);
    expect(ALLOWED_ORDER_TRANSITIONS.COMPLETED).toEqual([]);
    expect(ALLOWED_ORDER_TRANSITIONS.CANCELLED).toEqual([]);
    expect(canTransitionOrderStatus('RECEIVED', 'PREPARING')).toBe(true);
    expect(canTransitionOrderStatus('RECEIVED', 'READY')).toBe(false);
    expect(canTransitionOrderStatus('COMPLETED', 'PREPARING')).toBe(false);
  });

  it('validates valid transitions and cleans non-cancel reasons', () => {
    expect(validateOrderTransition('RECEIVED', 'PREPARING', null)).toEqual({
      fromStatus: 'RECEIVED',
      toStatus: 'PREPARING',
      reason: null,
    });
    expect(validateOrderTransition('PREPARING', 'CANCELLED', '  Sin insumos  ')).toEqual({
      fromStatus: 'PREPARING',
      toStatus: 'CANCELLED',
      reason: 'Sin insumos',
    });
  });

  it('rejects disallowed/duplicate/skip transitions with INVALID_TRANSITION details', () => {
    expect(() => validateOrderTransition('RECEIVED', 'READY', null)).toThrowError(
      expect.objectContaining({
        code: 'INVALID_TRANSITION',
        details: { currentStatus: 'RECEIVED', requestedStatus: 'READY' },
      }),
    );
    expect(() => validateOrderTransition('COMPLETED', 'COMPLETED', null)).toThrowError(
      expect.objectContaining({ code: 'INVALID_TRANSITION' }),
    );
    expect(() => validateOrderTransition('CANCELLED', 'RECEIVED', null)).toThrowError(
      expect.objectContaining({ code: 'INVALID_TRANSITION' }),
    );
  });

  it('requires a reason for cancellation and forbids reasons otherwise', () => {
    expect(() => validateOrderTransition('RECEIVED', 'CANCELLED', '')).toThrowError(
      expect.objectContaining({ code: 'VALIDATION_ERROR' }),
    );
    expect(() => validateOrderTransition('RECEIVED', 'CANCELLED', '   ')).toThrowError(
      expect.objectContaining({ code: 'VALIDATION_ERROR' }),
    );
    expect(() => validateOrderTransition('RECEIVED', 'CANCELLED', 'x'.repeat(201))).toThrowError(
      expect.objectContaining({ code: 'VALIDATION_ERROR' }),
    );
    expect(() => validateOrderTransition('RECEIVED', 'PREPARING', 'motivo')).toThrowError(
      expect.objectContaining({ code: 'VALIDATION_ERROR' }),
    );
  });

  it('blocks payment changes on cancelled orders and detects no-op updates', () => {
    expect(() => validatePaymentStatusChange('CANCELLED', 'UNPAID', 'PAID')).toThrowError(
      expect.objectContaining({ code: 'ORDER_CANCELLED' }),
    );
    expect(validatePaymentStatusChange('RECEIVED', 'UNPAID', 'PAID')).toBe(true);
    expect(validatePaymentStatusChange('RECEIVED', 'PAID', 'PAID')).toBe(false);
  });
});
