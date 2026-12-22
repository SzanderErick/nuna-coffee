export const SAVED_ORDERS_STORAGE_KEY = 'nuna.saved-orders.v1';
const MAX_SAVED_ORDERS = 100;

export interface SavedOrder {
  orderNumber: string;
  trackingToken: string;
  createdAt: string;
  totalCents: number;
  customerName: string;
  fulfillmentType: 'PICKUP' | 'DELIVERY';
}

function isSavedOrder(value: unknown): value is SavedOrder {
  if (!value || typeof value !== 'object') return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.orderNumber === 'string' &&
    typeof item.trackingToken === 'string' &&
    typeof item.createdAt === 'string' &&
    typeof item.totalCents === 'number' &&
    typeof item.customerName === 'string' &&
    (item.fulfillmentType === 'PICKUP' || item.fulfillmentType === 'DELIVERY')
  );
}

function resolveStorage(storage?: Storage | null): Storage | null {
  if (storage) return storage;
  if (typeof window !== 'undefined') {
    try {
      return window.localStorage;
    } catch {
      return null;
    }
  }
  return null;
}

export function loadSavedOrders(storage?: Storage | null): SavedOrder[] {
  const target = resolveStorage(storage);
  if (!target) return [];
  try {
    const raw = target.getItem(SAVED_ORDERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isSavedOrder);
  } catch {
    return [];
  }
}

/** Saves a new order at the top (deduped by orderNumber), capped at 100 entries. */
export function saveOrderToHistory(order: SavedOrder, storage?: Storage | null): SavedOrder[] {
  const target = resolveStorage(storage);
  const existing = loadSavedOrders(target);
  const next = [order, ...existing.filter((item) => item.orderNumber !== order.orderNumber)].slice(
    0,
    MAX_SAVED_ORDERS,
  );
  if (target) {
    try {
      target.setItem(SAVED_ORDERS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // storage may be unavailable or full; saving history must never break checkout
    }
  }
  return next;
}
