import { apiFetch } from '@/lib/api/client';
import type { OrderPublic } from '@/modules/ordering/ordering.types';

export function fetchOrderTracking(trackingToken: string): Promise<OrderPublic> {
  return apiFetch<OrderPublic>(`/api/orders/${encodeURIComponent(trackingToken)}`);
}
