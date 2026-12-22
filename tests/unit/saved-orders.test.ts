import { beforeEach, describe, expect, it } from 'vitest';
import {
  loadSavedOrders,
  SAVED_ORDERS_STORAGE_KEY,
  saveOrderToHistory,
  type SavedOrder,
} from '@/modules/orders-history/savedOrders';

const order: SavedOrder = {
  orderNumber: 'N-20261222-001',
  trackingToken: 'abcdefghijklmnopqrstuvwxyzABCDEF',
  createdAt: '2026-12-22T14:30:00.000Z',
  totalCents: 2900,
  customerName: 'Ana Quispe',
  fulfillmentType: 'PICKUP',
};

describe('saved orders localStorage', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('returns an empty list when nothing or invalid data is stored', () => {
    expect(loadSavedOrders()).toEqual([]);
    window.localStorage.setItem(SAVED_ORDERS_STORAGE_KEY, '{bad json');
    expect(loadSavedOrders()).toEqual([]);
    window.localStorage.setItem(SAVED_ORDERS_STORAGE_KEY, JSON.stringify([{ foo: 'bar' }]));
    expect(loadSavedOrders()).toEqual([]);
  });

  it('saves orders newest first, deduped by orderNumber', () => {
    saveOrderToHistory(order);
    saveOrderToHistory({ ...order, orderNumber: 'N-20261222-002', trackingToken: 'b'.repeat(32) });
    saveOrderToHistory({ ...order, totalCents: 3300 });
    const saved = loadSavedOrders();
    expect(saved).toHaveLength(2);
    expect(saved[0]).toEqual({ ...order, totalCents: 3300 });
    expect(saved[1]?.orderNumber).toBe('N-20261222-002');
  });
});
