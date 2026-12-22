// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { GET as trackingGet } from '@/app/api/orders/[trackingToken]/route';
import { resetRateLimits } from '@/lib/api/rate-limit';
import { toOrderPublic } from '@/modules/ordering/order.mappers';
import { getOrderByTrackingToken } from '@/modules/ordering/orders.service';
import { validateContractResponse } from '../contract/contract-validator';
import type {
  OrderItemOptionRow,
  OrderItemRow,
  OrderRow,
  OrderStatusEventRow,
} from '@/lib/supabase/types';

const ENV_KEYS = ['NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_ANON_KEY', 'SUPABASE_SERVICE_ROLE_KEY'];
const VALID_TOKEN = 'abcdefghijklmnopqrstuvwxyzABCDEF';

const orderRow: OrderRow = {
  id: '88888888-8888-4888-8888-888888888888',
  order_number: 'N-20261222-001',
  tracking_token: VALID_TOKEN,
  customer_name: 'Ana Quispe',
  customer_phone: '+59171234567',
  fulfillment_type: 'PICKUP',
  pickup_time: '10:30',
  delivery_reference: null,
  notes: 'Sin azúcar',
  status: 'PREPARING',
  payment_method: 'QR',
  payment_status: 'PAYMENT_SUBMITTED',
  currency: 'BOB',
  subtotal_cents: 2900,
  total_cents: 2900,
  payment_proof_path: 'orders/88888888-8888-4888-8888-888888888888/proof.png',
  payment_proof_mime_type: 'image/png',
  payment_proof_size_bytes: 1234,
  payment_proof_uploaded_at: '2026-12-22T14:30:00.000Z',
  created_at: '2026-12-22T14:30:00.000Z',
  updated_at: '2026-12-22T14:35:00.000Z',
  status_updated_at: '2026-12-22T14:35:00.000Z',
};

const itemRow: OrderItemRow = {
  id: '99999999-9999-4999-8999-999999999999',
  order_id: orderRow.id,
  product_id: '11111111-1111-4111-8111-111111111111',
  product_name: 'Latte',
  unit_price_cents: 2900,
  quantity: 1,
  line_total_cents: 2900,
  notes: null,
  created_at: orderRow.created_at,
};

const optionRow: OrderItemOptionRow = {
  id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  order_item_id: itemRow.id,
  option_id: 'opt-grande',
  option_name: 'Grande',
  price_delta_cents: 500,
};

const events: OrderStatusEventRow[] = [
  {
    id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    order_id: orderRow.id,
    from_status: null,
    to_status: 'RECEIVED',
    reason: null,
    changed_by_auth_user_id: null,
    changed_by_email: null,
    created_at: '2026-12-22T14:30:00.000Z',
  },
  {
    id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    order_id: orderRow.id,
    from_status: 'RECEIVED',
    to_status: 'PREPARING',
    reason: null,
    changed_by_auth_user_id: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
    changed_by_email: 'admin@nunacoffee.local',
    created_at: '2026-12-22T14:35:00.000Z',
  },
];

describe('public order tracking projection and route', () => {
  beforeEach(() => resetRateLimits());
  afterEach(() => {
    for (const key of ENV_KEYS) delete process.env[key];
  });

  it('exposes tracking contact fields and excludes phone, proof URLs, and admin actors', () => {
    const optionsByItem = new Map([[itemRow.id, [optionRow]]]);
    const projected = toOrderPublic(orderRow, [itemRow], optionsByItem, events, '+59170000000');
    const serialized = JSON.stringify(projected);

    expect(projected.orderNumber).toBe('N-20261222-001');
    expect(projected.customerName).toBe('Ana Quispe');
    expect(projected.storeWhatsappNumber).toBe('+59170000000');
    expect(projected.paymentStatus).toBe('PAYMENT_SUBMITTED');
    expect(projected.items[0]?.options[0]?.optionName).toBe('Grande');
    expect(projected.statusEvents).toHaveLength(2);
    expect(serialized).not.toContain('customerPhone');
    expect(serialized).not.toContain('customer_phone');
    expect(serialized).not.toContain('71234567');
    expect(serialized).not.toContain('payment_proof');
    expect(serialized).not.toContain('paymentProof');
    expect(serialized).not.toContain('admin@nunacoffee.local');
    expect(serialized).not.toContain('dddddddd-dddd-4ddd-8ddd-dddddddddddd');
    expect(Object.keys(projected.statusEvents[1] ?? {})).toEqual([
      'id',
      'fromStatus',
      'toStatus',
      'reason',
      'createdAt',
    ]);
  });

  it('matches the OpenAPI OrderPublic schema', async () => {
    const optionsByItem = new Map([[itemRow.id, [optionRow]]]);
    const projected = toOrderPublic(orderRow, [itemRow], optionsByItem, events, '+59170000000');
    const errors = await validateContractResponse('/api/orders/{trackingToken}', 'get', 200, projected);
    expect(errors).toEqual([]);
  });

  it('returns 404 ORDER_NOT_FOUND for malformed tracking tokens', async () => {
    await expect(getOrderByTrackingToken('short-token')).rejects.toMatchObject({
      code: 'ORDER_NOT_FOUND',
      status: 404,
    });
    const response = await trackingGet(
      new Request('http://localhost:3000/api/orders/short-token', {
        headers: { 'x-forwarded-for': '10.2.0.1' },
      }),
      { params: Promise.resolve({ trackingToken: 'short-token' }) },
    );
    expect(response.status).toBe(404);
    expect((await response.json()).error.code).toBe('ORDER_NOT_FOUND');
  });

  it('fails safely when Supabase is not configured for a well-formed token', async () => {
    const response = await trackingGet(
      new Request(`http://localhost:3000/api/orders/${VALID_TOKEN}`, {
        headers: { 'x-forwarded-for': '10.2.0.2' },
      }),
      { params: Promise.resolve({ trackingToken: VALID_TOKEN }) },
    );
    expect(response.status).toBe(500);
    expect((await response.json()).error.code).toBe('INTERNAL_ERROR');
  });
});
