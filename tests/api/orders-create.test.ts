// @vitest-environment node
import { beforeEach, describe, expect, it } from 'vitest';
import { POST as createOrderRoute } from '@/app/api/orders/route';
import { resetRateLimits } from '@/lib/api/rate-limit';
import {
  orderCreatePayloadSchema,
  resolvePickupTimeForOrder,
} from '@/modules/ordering/ordering.schemas';
import { PICKUP_TIME_PENDING } from '@/lib/domain/whatsapp';
import { validateImageFile } from '@/lib/supabase/storage';

const ENV_KEYS = ['NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_ANON_KEY', 'SUPABASE_SERVICE_ROLE_KEY'];

function buildOrderForm(payload: unknown, proof?: File) {
  const form = new FormData();
  form.append('payload', typeof payload === 'string' ? payload : JSON.stringify(payload));
  if (proof) form.append('paymentProof', proof);
  return form;
}

const validPayload = {
  items: [{ productId: '11111111-1111-4111-8111-111111111111', quantity: 1, optionIds: [] }],
  customerName: 'Ana Quispe',
  customerPhone: '71234567',
  fulfillmentType: 'PICKUP',
  pickupTime: '10:30',
  deliveryReference: null,
  notes: null,
  paymentMethod: 'CASH_ON_PICKUP',
};

describe('POST /api/orders validation', () => {
  beforeEach(() => {
    resetRateLimits();
    for (const key of ENV_KEYS) delete process.env[key];
  });

  it('requires a payload part', async () => {
    const form = new FormData();
    form.append('other', 'x');
    const response = await createOrderRoute(
      new Request('http://localhost:3000/api/orders', {
        method: 'POST',
        headers: { 'x-forwarded-for': '10.1.0.1' },
        body: form,
      }),
    );
    expect(response.status).toBe(422);
    expect((await response.json()).error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects malformed payload JSON with 400', async () => {
    const response = await createOrderRoute(
      new Request('http://localhost:3000/api/orders', {
        method: 'POST',
        headers: { 'x-forwarded-for': '10.1.0.2' },
        body: buildOrderForm('{bad'),
      }),
    );
    expect(response.status).toBe(400);
    expect((await response.json()).error.code).toBe('BAD_REQUEST');
  });

  it('does not require client pickupTime for PICKUP and auto-assigns "Por confirmar"', () => {
    const pickupWithoutTime = orderCreatePayloadSchema.safeParse({
      ...validPayload,
      pickupTime: undefined,
    });
    expect(pickupWithoutTime.success).toBe(true);
    expect(resolvePickupTimeForOrder('PICKUP')).toBe(PICKUP_TIME_PENDING);
    expect(resolvePickupTimeForOrder('DELIVERY')).toBeNull();

    const deliveryWithPickup = orderCreatePayloadSchema.safeParse({
      ...validPayload,
      fulfillmentType: 'DELIVERY',
      pickupTime: '10:30',
      deliveryReference: 'Av. Universitaria #123',
    });
    expect(deliveryWithPickup.success).toBe(false);

    expect(orderCreatePayloadSchema.safeParse(validPayload).success).toBe(true);
  });

  it('requires customer name and surname (at least two words)', () => {
    const singleWord = orderCreatePayloadSchema.safeParse({
      ...validPayload,
      customerName: 'Ana',
    });
    expect(singleWord.success).toBe(false);
    if (!singleWord.success) {
      expect(singleWord.error.issues[0]?.message).toBe('Por favor ingresa tu nombre y apellido.');
    }
    const multiSpace = orderCreatePayloadSchema.safeParse({
      ...validPayload,
      customerName: '  Ana   Quispe  ',
    });
    expect(multiSpace.success).toBe(true);
    if (multiSpace.success) expect(multiSpace.data.customerName).toBe('Ana Quispe');
  });

  it('validates QR proof files (MIME, size, presence)', () => {
    const valid = new File([new Uint8Array([1, 2, 3])], 'proof.png', { type: 'image/png' });
    expect(validateImageFile(valid)).toMatchObject({ mime: 'image/png', ext: 'png', size: 3 });
    expect(() => validateImageFile(null)).toThrowError(/comprobante/i);
    const badType = new File(['hello'], 'proof.txt', { type: 'text/plain' });
    expect(() => validateImageFile(badType)).toThrowError(/comprobante/i);
  });

  it('fails safely (500 envelope) when Supabase is not configured', async () => {
    const response = await createOrderRoute(
      new Request('http://localhost:3000/api/orders', {
        method: 'POST',
        headers: { 'x-forwarded-for': '10.1.0.3' },
        body: buildOrderForm(validPayload),
      }),
    );
    expect(response.status).toBe(500);
    expect((await response.json()).error.code).toBe('INTERNAL_ERROR');
  });
});
