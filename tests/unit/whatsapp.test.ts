import { describe, expect, it } from 'vitest';
import { buildWhatsAppMessage, buildWhatsAppUrl } from '@/lib/domain/whatsapp';

describe('WhatsApp handoff', () => {
  it('builds a prefilled pickup QR message in es-BO', () => {
    const message = buildWhatsAppMessage({
      customerName: 'Ana Quispe',
      orderNumber: 'N-20261222-001',
      totalCents: 3300,
      fulfillmentType: 'PICKUP',
      pickupTime: '10:30',
      paymentMethod: 'QR',
      paymentStatus: 'PAYMENT_SUBMITTED',
      trackingUrl: 'https://nuna.example/order/abc',
    });
    expect(message).toContain('Hola Nuna Coffee, soy Ana Quispe.');
    expect(message).toContain('N-20261222-001');
    expect(message).toContain('Bs 33.00');
    expect(message).toContain('Lo recogeré a las 10:30.');
    expect(message).toContain('Pago por QR - comprobante enviado (Comprobante enviado).');
    expect(message).toContain('Seguimiento: https://nuna.example/order/abc');
  });

  it('builds delivery cash message and safe wa.me URL', () => {
    const message = buildWhatsAppMessage({
      customerName: 'José & María',
      orderNumber: 'N-20261222-002',
      totalCents: 4500,
      fulfillmentType: 'DELIVERY',
      deliveryReference: 'Av. Universitaria #123, portón azul',
      paymentMethod: 'CASH_ON_PICKUP',
      paymentStatus: 'UNPAID',
      trackingUrl: 'https://nuna.example/order/def',
    });
    expect(message).toContain('Delivery a: Av. Universitaria #123, portón azul.');
    expect(message).toContain('Efectivo al recoger (Pendiente de pago).');
    const url = buildWhatsAppUrl('+59171234567', message);
    expect(url.startsWith('https://wa.me/59171234567?text=')).toBe(true);
    expect(url).not.toContain(' ');
    expect(url).toContain(encodeURIComponent('José & María'));
  });
});
