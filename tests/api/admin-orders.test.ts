// @vitest-environment node
import { beforeEach, describe, expect, it } from 'vitest';
import { GET as listOrdersGet } from '@/app/api/admin/orders/route';
import { PATCH as statusPatch } from '@/app/api/admin/orders/[orderId]/status/route';
import { PATCH as paymentPatch } from '@/app/api/admin/orders/[orderId]/payment/route';
import { PATCH as pickupTimePatch } from '@/app/api/admin/orders/[orderId]/pickup-time/route';
import { resetRateLimits } from '@/lib/api/rate-limit';
import {
  adminOrderListQuerySchema,
  orderPaymentUpdateSchema,
  orderPickupTimeUpdateSchema,
  orderStatusUpdateSchema,
} from '@/modules/admin-orders/admin-orders.schemas';
import { getAdminOrder } from '@/modules/admin-orders/admin-orders.service';

const ENV_KEYS = ['NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_ANON_KEY', 'SUPABASE_SERVICE_ROLE_KEY'];

describe('admin orders API guards and schemas', () => {
  beforeEach(() => {
    resetRateLimits();
    for (const key of ENV_KEYS) delete process.env[key];
  });

  it('protects all admin order endpoints with 401 UNAUTHENTICATED without a Supabase session', async () => {
    const listResponse = await listOrdersGet(new Request('http://localhost:3000/api/admin/orders?view=active'));
    expect(listResponse.status).toBe(401);
    expect((await listResponse.json()).error.code).toBe('UNAUTHENTICATED');

    const statusResponse = await statusPatch(
      new Request('http://localhost:3000/api/admin/orders/88888888-8888-4888-8888-888888888888/status', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ toStatus: 'PREPARING' }),
      }),
      { params: Promise.resolve({ orderId: '88888888-8888-4888-8888-888888888888' }) },
    );
    expect(statusResponse.status).toBe(401);

    const paymentResponse = await paymentPatch(
      new Request('http://localhost:3000/api/admin/orders/88888888-8888-4888-8888-888888888888/payment', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ paymentStatus: 'PAID' }),
      }),
      { params: Promise.resolve({ orderId: '88888888-8888-4888-8888-888888888888' }) },
    );
    expect(paymentResponse.status).toBe(401);

    const pickupResponse = await pickupTimePatch(
      new Request('http://localhost:3000/api/admin/orders/88888888-8888-4888-8888-888888888888/pickup-time', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ pickupTime: '18:30' }),
      }),
      { params: Promise.resolve({ orderId: '88888888-8888-4888-8888-888888888888' }) },
    );
    expect(pickupResponse.status).toBe(401);
  });

  it('returns 404 ORDER_NOT_FOUND for malformed order ids without touching Supabase', async () => {
    await expect(getAdminOrder('not-a-uuid')).rejects.toMatchObject({ code: 'ORDER_NOT_FOUND' });
  });

  it('validates list query defaults and bounds', () => {
    const parsed = adminOrderListQuerySchema.parse({});
    expect(parsed).toEqual({ view: 'active', limit: 50, offset: 0 });
    expect(
      adminOrderListQuerySchema.parse({ view: 'history', status: 'COMPLETED', limit: '10', offset: '5' }),
    ).toMatchObject({ view: 'history', status: 'COMPLETED', limit: 10, offset: 5 });
    expect(adminOrderListQuerySchema.safeParse({ limit: '500' }).success).toBe(false);
    expect(adminOrderListQuerySchema.safeParse({ status: 'UNKNOWN' }).success).toBe(false);
    expect(adminOrderListQuerySchema.safeParse({ date: '22-12-2026' }).success).toBe(false);
  });

  it('validates status and payment update bodies', () => {
    expect(orderStatusUpdateSchema.safeParse({ toStatus: 'CANCELLED', reason: 'Sin insumos' }).success).toBe(true);
    expect(orderStatusUpdateSchema.safeParse({ toStatus: 'READY' }).success).toBe(true);
    expect(orderStatusUpdateSchema.safeParse({ toStatus: 'RECEIVED' }).success).toBe(false);
    expect(orderStatusUpdateSchema.safeParse({ toStatus: 'PREPARING', extra: true }).success).toBe(false);
    expect(orderPaymentUpdateSchema.safeParse({ paymentStatus: 'PAID' }).success).toBe(true);
    expect(orderPaymentUpdateSchema.safeParse({ paymentStatus: 'PAYMENT_SUBMITTED' }).success).toBe(false);
    expect(orderPickupTimeUpdateSchema.safeParse({ pickupTime: '18:30' }).success).toBe(true);
    expect(orderPickupTimeUpdateSchema.safeParse({ pickupTime: '  ' }).success).toBe(false);
    expect(orderPickupTimeUpdateSchema.safeParse({ pickupTime: 'x'.repeat(41) }).success).toBe(false);
    expect(orderPickupTimeUpdateSchema.safeParse({ pickupTime: '18:30', extra: true }).success).toBe(false);
  });
});
