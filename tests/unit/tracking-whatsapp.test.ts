import { describe, expect, it } from 'vitest';
import {
  buildItemsSummary,
  buildStoreContactWhatsAppUrl,
  buildTrackingWhatsAppMessage,
  buildTrackingWhatsAppUrl,
  STORE_CONTACT_MESSAGE,
} from '@/lib/domain/whatsapp';

describe('generic store contact WhatsApp links', () => {
  it('prefills the default contact message encoded with encodeURIComponent', () => {
    const url = buildStoreContactWhatsAppUrl(' +591 712 34567 ');
    expect(url.startsWith('https://wa.me/59171234567?text=')).toBe(true);
    expect(url).toContain(encodeURIComponent(STORE_CONTACT_MESSAGE));
    expect(STORE_CONTACT_MESSAGE).toBe(
      'Hola Nuna Coffee, tengo una consulta sobre el menú o los pedidos.',
    );
  });
});

describe('tracking WhatsApp contact', () => {
  it('builds a readable items summary', () => {
    expect(
      buildItemsSummary([
        { productName: 'Latte', quantity: 1, options: [{ optionName: 'Grande' }] },
        { productName: 'Café del Día', quantity: 2, options: [] },
      ]),
    ).toBe('1 × Latte (Grande), 2 × Café del Día');
  });

  it('builds the PICKUP tracking message with pending pickup confirmation', () => {
    const message = buildTrackingWhatsAppMessage({
      customerName: 'Ana Quispe',
      orderNumber: 'N-20261222-001',
      totalCents: 2900,
      fulfillmentType: 'PICKUP',
      paymentMethod: 'QR',
      paymentStatus: 'PAYMENT_SUBMITTED',
      trackingUrl: 'https://nuna-coffee.vercel.app/order/token',
    });
    expect(message).toBe(
      'Hola Nuna Coffee, soy Ana Quispe. Acabo de realizar el pedido N-20261222-001 por Bs 29.00. Pasaré a recogerlo al local (hora por confirmar por el local). Pago: Pago por QR (Comprobante enviado). Seguimiento: https://nuna-coffee.vercel.app/order/token',
    );
    expect(message).not.toContain('10:30');
  });

  it('builds the DELIVERY tracking message with pending delivery confirmation', () => {
    const message = buildTrackingWhatsAppMessage({
      customerName: 'José & María',
      orderNumber: 'N-20261222-002',
      totalCents: 5900,
      fulfillmentType: 'DELIVERY',
      paymentMethod: 'CASH_ON_PICKUP',
      paymentStatus: 'UNPAID',
      trackingUrl: 'https://nuna-coffee.vercel.app/order/token2',
    });
    expect(message).toBe(
      'Hola Nuna Coffee, soy José & María. Acabo de realizar el pedido N-20261222-002 por Bs 59.00. Lo pedí a domicilio (hora de entrega por confirmar por el local). Pago: Efectivo al recoger (Pendiente de pago). Seguimiento: https://nuna-coffee.vercel.app/order/token2',
    );
  });

  it('builds a wa.me URL stripping plus/spaces from store whatsapp_number and encoding the message', () => {
    const url = buildTrackingWhatsAppUrl(' +591 712 34567 ', {
      customerName: 'José & María',
      orderNumber: 'N-20261222-002',
      totalCents: 5900,
      fulfillmentType: 'DELIVERY',
      paymentMethod: 'CASH_ON_PICKUP',
      paymentStatus: 'UNPAID',
      trackingUrl: 'https://nuna-coffee.vercel.app/order/token2',
    });
    expect(url.startsWith('https://wa.me/59171234567?text=')).toBe(true);
    const decoded = decodeURIComponent(url.split('?text=')[1] ?? '');
    expect(decoded).toContain('Hola Nuna Coffee, soy José & María.');
    expect(decoded).toContain('Lo pedí a domicilio (hora de entrega por confirmar por el local).');
  });
});
