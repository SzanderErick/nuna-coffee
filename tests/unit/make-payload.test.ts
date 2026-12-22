import { describe, expect, it } from 'vitest';
import {
  buildAdminOrderUrl,
  buildItemsSummary,
  buildMakeWebhookPayload,
  DEFAULT_PUBLIC_SITE_URL,
  type MakeWebhookPayloadInput,
} from '@/modules/ordering/make-webhook-payload';

const baseInput: MakeWebhookPayloadInput = {
  orderId: '88888888-8888-4888-8888-888888888888',
  orderNumber: 'N-20261222-001',
  createdAt: '2026-12-22T14:30:00.000Z',
  status: 'RECEIVED',
  paymentMethod: 'QR',
  paymentStatus: 'PAYMENT_SUBMITTED',
  fulfillmentType: 'PICKUP',
  pickupTime: '10:30',
  deliveryReference: null,
  notes: 'Sin azúcar',
  customerName: 'Ana Quispe',
  customerPhone: '+59171234567',
  subtotalCents: 2900,
  totalCents: 2900,
  currency: 'BOB',
  items: [
    {
      productName: 'Latte',
      quantity: 1,
      unitPriceCents: 2900,
      lineTotalCents: 2900,
      notes: null,
      options: [
        { optionName: 'Grande', priceDeltaCents: 500 },
        { optionName: 'Leche de avena', priceDeltaCents: 400 },
      ],
    },
  ],
  trackingUrl: 'https://nuna-coffee.vercel.app/order/abc',
  whatsappUrl: 'https://wa.me/59171234567?text=hola',
  hasPaymentProof: true,
  paymentProofUrl: 'https://example.supabase.co/storage/v1/object/sign/payment-proofs/x',
  siteBaseUrl: 'https://nuna-coffee.vercel.app',
};

describe('Make webhook payload', () => {
  it('includes top-level convenience fields, itemsSummary, totalBs and adminUrl', () => {
    const payload = buildMakeWebhookPayload(baseInput);
    expect(payload).toMatchObject({
      event: 'order.created',
      orderNumber: 'N-20261222-001',
      orderId: '88888888-8888-4888-8888-888888888888',
      customerName: 'Ana Quispe',
      customerPhone: '+59171234567',
      fulfillmentType: 'PICKUP',
      paymentMethod: 'QR',
      paymentStatus: 'PAYMENT_SUBMITTED',
      totalBs: 29,
      totalCents: 2900,
      itemsSummary: '1 × Latte (Grande, Leche de avena)',
      adminUrl: 'https://nuna-coffee.vercel.app/admin/orders/88888888-8888-4888-8888-888888888888',
    });
    expect(typeof payload.sentAt).toBe('string');
    const order = payload.order as Record<string, unknown>;
    expect(order).toMatchObject({
      id: baseInput.orderId,
      orderId: baseInput.orderId,
      orderNumber: baseInput.orderNumber,
      totalBs: 29,
      itemsSummary: '1 × Latte (Grande, Leche de avena)',
      adminUrl: baseInput.siteBaseUrl + '/admin/orders/' + baseInput.orderId,
      trackingUrl: baseInput.trackingUrl,
      whatsappUrl: baseInput.whatsappUrl,
      hasPaymentProof: true,
      paymentProofUrl: baseInput.paymentProofUrl,
    });
  });

  it('formats a readable multi-item summary', () => {
    expect(
      buildItemsSummary([
        ...baseInput.items,
        {
          productName: 'Café del Día',
          quantity: 2,
          unitPriceCents: 1500,
          lineTotalCents: 3000,
          notes: null,
          options: [],
        },
      ]),
    ).toBe('1 × Latte (Grande, Leche de avena); 2 × Café del Día');
  });

  it('builds adminUrl from NEXT_PUBLIC_SITE_URL with production fallback and trims slashes', () => {
    const previous = process.env.NEXT_PUBLIC_SITE_URL;
    try {
      delete process.env.NEXT_PUBLIC_SITE_URL;
      expect(buildAdminOrderUrl(baseInput.orderId)).toBe(
        `${DEFAULT_PUBLIC_SITE_URL}/admin/orders/${baseInput.orderId}`,
      );
      process.env.NEXT_PUBLIC_SITE_URL = 'https://nuna.example///';
      expect(buildAdminOrderUrl(baseInput.orderId)).toBe(
        `https://nuna.example/admin/orders/${baseInput.orderId}`,
      );
      const payload = buildMakeWebhookPayload(baseInput);
      expect((payload.order as Record<string, unknown>).adminUrl).toBe(
        'https://nuna-coffee.vercel.app/admin/orders/88888888-8888-4888-8888-888888888888',
      );
    } finally {
      if (previous === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
      else process.env.NEXT_PUBLIC_SITE_URL = previous;
    }
  });
});
