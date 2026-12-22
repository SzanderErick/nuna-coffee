import { describe, expect, it } from 'vitest';
import {
  computeLineTotalCents,
  computeOrderTotals,
  computeUnitPriceCents,
} from '@/lib/domain/pricing';
import { formatOrderNumber, ORDER_NUMBER_REGEX } from '@/lib/domain/order-number';

describe('pricing', () => {
  it('computes unit price from base + option deltas', () => {
    expect(computeUnitPriceCents(2000, [500, 400])).toBe(2900);
    expect(computeUnitPriceCents(2000, [])).toBe(2000);
  });

  it('computes line and order totals in integer centavos', () => {
    expect(computeLineTotalCents(2900, 2)).toBe(5800);
    const totals = computeOrderTotals([
      { basePriceCents: 2000, optionDeltasCents: [500, 400], quantity: 2 },
      { basePriceCents: 1500, optionDeltasCents: [], quantity: 1 },
    ]);
    expect(totals.subtotalCents).toBe(7300);
    expect(totals.totalCents).toBe(7300);
    expect(totals.lines[0]).toEqual({ unitPriceCents: 2900, lineTotalCents: 5800 });
  });
});

describe('order number formatting', () => {
  it('formats N-YYYYMMDD-NNN with zero padding', () => {
    expect(formatOrderNumber('20261222', 1)).toBe('N-20261222-001');
    expect(formatOrderNumber('20261222', 42)).toBe('N-20261222-042');
    expect(formatOrderNumber('20261222', 1234)).toBe('N-20261222-1234');
    expect(ORDER_NUMBER_REGEX.test(formatOrderNumber('20261222', 7))).toBe(true);
  });

  it('rejects invalid date keys and sequences', () => {
    expect(() => formatOrderNumber('2026-12-22', 1)).toThrow();
    expect(() => formatOrderNumber('20261222', 0)).toThrow();
  });
});
