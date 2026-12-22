// @vitest-environment node
import { beforeEach, describe, expect, it } from 'vitest';
import { DELETE as deleteOrderDelete } from '@/app/api/admin/orders/[orderId]/route';
import { POST as cleanupPost } from '@/app/api/admin/orders/cleanup-history/route';
import { resetRateLimits } from '@/lib/api/rate-limit';
import { handleApiError } from '@/lib/api/response';
import { AppError } from '@/lib/domain/errors';
import {
  assertOrderHistoryDeletable,
  isOrderHistoryDeletable,
} from '@/lib/domain/state-machine';

const ENV_KEYS = ['NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_ANON_KEY', 'SUPABASE_SERVICE_ROLE_KEY'];
const ID = '88888888-8888-4888-8888-888888888888';

describe('admin history order deletion guards', () => {
  beforeEach(() => {
    resetRateLimits();
    for (const key of ENV_KEYS) delete process.env[key];
  });

  it('protects DELETE /api/admin/orders/[orderId] and cleanup-history with 401', async () => {
    const deleteResponse = await deleteOrderDelete(
      new Request(`http://localhost:3000/api/admin/orders/${ID}`, { method: 'DELETE' }),
      { params: Promise.resolve({ orderId: ID }) },
    );
    expect(deleteResponse.status).toBe(401);
    expect((await deleteResponse.json()).error.code).toBe('UNAUTHENTICATED');

    const cleanupResponse = await cleanupPost();
    expect(cleanupResponse.status).toBe(401);
    expect((await cleanupResponse.json()).error.code).toBe('UNAUTHENTICATED');
  });

  it('allows COMPLETED + PAID and CANCELLED history orders, while protecting active orders', () => {
    expect(() => assertOrderHistoryDeletable('COMPLETED', 'PAID')).not.toThrow();
    expect(() => assertOrderHistoryDeletable('CANCELLED', 'PAID')).not.toThrow();
    expect(() => assertOrderHistoryDeletable('CANCELLED', 'UNPAID')).not.toThrow();
    expect(() => assertOrderHistoryDeletable('CANCELLED', 'PAYMENT_SUBMITTED')).not.toThrow();
    expect(isOrderHistoryDeletable('CANCELLED', 'UNPAID')).toBe(true);
    expect(isOrderHistoryDeletable('COMPLETED', 'PAID')).toBe(true);
    expect(isOrderHistoryDeletable('COMPLETED', 'UNPAID')).toBe(false);
    expect(() => assertOrderHistoryDeletable('RECEIVED', 'PAID')).toThrowError(
      expect.objectContaining({ code: 'ORDER_NOT_DELETABLE', status: 409 }),
    );
    expect(() => assertOrderHistoryDeletable('PREPARING', 'PAID')).toThrowError(
      expect.objectContaining({ code: 'ORDER_NOT_DELETABLE' }),
    );
    expect(() => assertOrderHistoryDeletable('READY', 'PAID')).toThrowError(
      expect.objectContaining({ code: 'ORDER_NOT_DELETABLE' }),
    );
    expect(() => assertOrderHistoryDeletable('COMPLETED', 'UNPAID')).toThrowError(
      expect.objectContaining({ code: 'ORDER_NOT_DELETABLE' }),
    );
    expect(() => assertOrderHistoryDeletable('COMPLETED', 'PAYMENT_SUBMITTED')).toThrowError(
      expect.objectContaining({ code: 'ORDER_NOT_DELETABLE' }),
    );
  });

  it('returns HTTP 409 with the Spanish message for non-deletable orders', async () => {
    const response = handleApiError(new AppError('ORDER_NOT_DELETABLE'));
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({
      error: {
        code: 'ORDER_NOT_DELETABLE',
        message:
          'Solo se pueden eliminar pedidos del historial que estén completados y pagados o cancelados.',
      },
    });
  });
});
