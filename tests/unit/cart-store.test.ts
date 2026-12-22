import { beforeEach, describe, expect, it } from 'vitest';
import { useCartStore } from '@/modules/cart/cart.store';

describe('cart store', () => {
  beforeEach(() => {
    useCartStore.setState({ lines: [] });
    window.localStorage.clear();
  });

  it('adds configured items, merges, increments, and clears only on clear()', () => {
    const input = {
      productId: 'p1',
      productName: 'Latte',
      basePriceCents: 2000,
      options: [{ optionId: 'grande', name: 'Grande', priceDeltaCents: 500 }],
    };
    const first = useCartStore.getState().addItem(input);
    expect(first.ok).toBe(true);
    useCartStore.getState().addItem({ ...input, quantity: 2 });
    const lines = useCartStore.getState().lines;
    expect(lines).toHaveLength(1);
    expect(lines[0]?.quantity).toBe(3);

    const lineId = lines[0]?.lineId ?? '';
    useCartStore.getState().increment(lineId);
    expect(useCartStore.getState().lines[0]?.quantity).toBe(4);
    useCartStore.getState().decrement(lineId);
    expect(useCartStore.getState().lines[0]?.quantity).toBe(3);

    useCartStore.getState().removeLine(lineId);
    expect(useCartStore.getState().lines).toHaveLength(0);

    useCartStore.getState().addItem(input);
    useCartStore.getState().clear();
    expect(useCartStore.getState().lines).toHaveLength(0);
  });

  it('persists under the versioned localStorage key', () => {
    useCartStore.getState().addItem({
      productId: 'p2',
      productName: 'Espresso',
      basePriceCents: 1200,
      options: [],
    });
    const raw = window.localStorage.getItem('nuna.cart.v1');
    expect(raw).toContain('Espresso');
  });
});
