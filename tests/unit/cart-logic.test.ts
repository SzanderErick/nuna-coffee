import { describe, expect, it } from 'vitest';
import {
  buildCartLine,
  buildLineId,
  clampQuantity,
  getCartTotalCents,
  getLineTotalCents,
  MAX_CART_LINES,
  MAX_LINE_QUANTITY,
  mergeCartLine,
} from '@/modules/cart/cart.logic';

const baseInput = {
  productId: 'p1',
  productName: 'Latte',
  basePriceCents: 2000,
  options: [
    { optionId: 'grande', name: 'Grande', priceDeltaCents: 500 },
    { optionId: 'avena', name: 'Leche de avena', priceDeltaCents: 400 },
  ],
  notes: '  Sin azúcar ',
  quantity: 2,
};

describe('cart logic', () => {
  it('builds line identity from product, sorted option ids, and normalized note', () => {
    const line = buildCartLine(baseInput);
    expect(line.lineId).toBe(buildLineId('p1', ['grande', 'avena'], 'Sin azúcar'));
    expect(line.optionIds).toEqual(['avena', 'grande']);
    expect(line.unitPriceCents).toBe(2900);
    expect(getLineTotalCents(line)).toBe(5800);
    expect(line.notes).toBe('Sin azúcar');
  });

  it('merges identical lines and caps quantity at 20', () => {
    const line = buildCartLine({ ...baseInput, quantity: 15 });
    const merged = mergeCartLine([line], buildCartLine({ ...baseInput, quantity: 10 }));
    expect(merged).toHaveLength(1);
    expect(merged[0]?.quantity).toBe(MAX_LINE_QUANTITY);
  });

  it('keeps different options as separate lines and totals correctly', () => {
    const first = buildCartLine(baseInput);
    const second = buildCartLine({ ...baseInput, options: [], notes: null, quantity: 1 });
    const lines = mergeCartLine([first], second);
    expect(lines).toHaveLength(2);
    expect(getCartTotalCents(lines)).toBe(5800 + 2000);
  });

  it('enforces max 20 distinct lines', () => {
    let lines = [] as ReturnType<typeof buildCartLine>[];
    for (let i = 0; i < MAX_CART_LINES; i += 1) {
      lines = mergeCartLine(lines, buildCartLine({ ...baseInput, productId: `p${i}`, options: [], notes: null }));
    }
    const extra = buildCartLine({ ...baseInput, productId: 'overflow', options: [], notes: null });
    expect(mergeCartLine(lines, extra)).toHaveLength(MAX_CART_LINES);
  });

  it('clamps quantities', () => {
    expect(clampQuantity(0)).toBe(1);
    expect(clampQuantity(99)).toBe(20);
    expect(clampQuantity(3.7)).toBe(3);
  });
});
