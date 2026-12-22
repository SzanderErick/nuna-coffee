import { apiFetch } from '@/lib/api/client';
import type {
  AdminOrderDetail,
  AdminOrderListResponse,
  CleanupHistoryResponse,
  DeletedOrderResponse,
} from './admin-orders.types';

export interface AdminOrderListParams {
  view: 'active' | 'history';
  status?: string;
  date?: string;
  limit?: number;
  offset?: number;
}

export function fetchAdminOrders(params: AdminOrderListParams): Promise<AdminOrderListResponse> {
  const query = new URLSearchParams();
  query.set('view', params.view);
  if (params.status) query.set('status', params.status);
  if (params.date) query.set('date', params.date);
  if (params.limit !== undefined) query.set('limit', String(params.limit));
  if (params.offset !== undefined) query.set('offset', String(params.offset));
  return apiFetch<AdminOrderListResponse>(`/api/admin/orders?${query.toString()}`);
}

export function fetchAdminOrder(orderId: string): Promise<AdminOrderDetail> {
  return apiFetch<AdminOrderDetail>(`/api/admin/orders/${encodeURIComponent(orderId)}`);
}

export function updateAdminOrderStatusRequest(
  orderId: string,
  toStatus: 'PREPARING' | 'READY' | 'COMPLETED' | 'CANCELLED',
  reason?: string | null,
): Promise<AdminOrderDetail> {
  return apiFetch<AdminOrderDetail>(`/api/admin/orders/${encodeURIComponent(orderId)}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ toStatus, reason: reason ?? null }),
  });
}

export function updateAdminOrderPaymentRequest(
  orderId: string,
  paymentStatus: 'PAID' | 'UNPAID',
): Promise<AdminOrderDetail> {
  return apiFetch<AdminOrderDetail>(`/api/admin/orders/${encodeURIComponent(orderId)}/payment`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ paymentStatus }),
  });
}

export function updateAdminOrderPickupTimeRequest(
  orderId: string,
  pickupTime: string,
): Promise<AdminOrderDetail> {
  return apiFetch<AdminOrderDetail>(
    `/api/admin/orders/${encodeURIComponent(orderId)}/pickup-time`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pickupTime }),
    },
  );
}

export function deleteAdminOrderRequest(orderId: string): Promise<DeletedOrderResponse> {
  return apiFetch<DeletedOrderResponse>(`/api/admin/orders/${encodeURIComponent(orderId)}`, {
    method: 'DELETE',
  });
}

export function cleanupAdminOrderHistoryRequest(): Promise<CleanupHistoryResponse> {
  return apiFetch<CleanupHistoryResponse>('/api/admin/orders/cleanup-history', {
    method: 'POST',
  });
}
