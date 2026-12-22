import { describe, expect, it } from 'vitest';
import {
  buildItemsSummary,
  buildTrackingWhatsAppMessage,
  buildTrackingWhatsAppUrl,
} from '@/lib/domain/whatsapp';

const items = [
  { productName: 'Latte', quantity: 1, options: [{ optionName: 'Grande' }, { optionName: 'Leche de avena' }] },
  { productName: 'Café del Día', quantity: 2, options: [] },
];

describe('tracking WhatsApp contact', () => {
  it('builds a readable items summary', () => {
    expect(buildItemsSummary(items)).toBe(
      '1 × Latte (Grande, Leche de avena), 2 × Café del Día',
    );
  });

  it('builds the prefilled tracking message with customer name, order, items and total', () => {
    const message = buildTrackingWhatsAppMessage({
      customerName: 'Ana Quispe',
      orderNumber: 'N-20261222-001',
      items,
      totalCents: 5900,
    });
    expect(message).toBe(
      'Hola, soy Ana Quispe. Hice el pedido N-20261222-001 (1 × Latte (Grande, Leche de avena), 2 × Café del Día) por un total de 59.00 Bs. Te escribo porque tengo una consulta o inconveniente con mi pedido.',
    );
  });

  it('builds a wa.me URL stripping plus/spaces from store whatsapp_number and encoding the message', () => {
    const url = buildTrackingWhatsAppUrl(' +591 712 34567 ', {
      customerName: 'José & María',
      orderNumber: 'N-20261222-002',
      items,
      totalCents: 5900,
    });
    expect(url.startsWith('https://wa.me/59171234567?text=')).toBe(true);
    const decoded = decodeURIComponent(url.split('?text=')[1] ?? '');
    expect(decoded).toContain('Hola, soy José & María.');
    expect(decoded).toContain('2 × Café del Día');
    expect(decoded).toContain('59.00 Bs');
  });
});
