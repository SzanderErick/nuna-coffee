import { apiFetch } from '@/lib/api/client';
import type { OrderCreatePayload } from './ordering.schemas';
import type { OrderCreatedResponse } from './ordering.types';

export async function createOrderRequest(
  payload: OrderCreatePayload,
  proof: File | null,
): Promise<OrderCreatedResponse> {
  const form = new FormData();
  form.append('payload', JSON.stringify(payload));
  if (proof) form.append('paymentProof', proof);
  return apiFetch<OrderCreatedResponse>('/api/orders', {
    method: 'POST',
    body: form,
  });
}
