import type { FulfillmentType, OrderStatus, PaymentMethod, PaymentStatus } from '@/lib/supabase/types';
import type { OrderItemSnapshot } from '@/modules/ordering/ordering.types';

export interface AdminOrderStatusEvent {
  id: string;
  fromStatus: OrderStatus | null;
  toStatus: OrderStatus;
  reason: string | null;
  changedByAuthUserId: string | null;
  changedByEmail: string | null;
  createdAt: string;
}

export interface AdminOrderSummary {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  fulfillmentType: FulfillmentType;
  pickupTime: string | null;
  deliveryReference: string | null;
  notes: string | null;
  customerName: string;
  customerPhone: string;
  currency: 'BOB';
  subtotalCents: number;
  totalCents: number;
  hasPaymentProof: boolean;
  createdAt: string;
  updatedAt: string;
  statusUpdatedAt: string;
  items: OrderItemSnapshot[];
}

export interface AdminOrderDetail extends AdminOrderSummary {
  paymentProofUrl: string | null;
  paymentProofMimeType: string | null;
  paymentProofSizeBytes: number | null;
  paymentProofUploadedAt: string | null;
  statusEvents: AdminOrderStatusEvent[];
}

export interface AdminOrderListResponse {
  orders: AdminOrderSummary[];
  total: number;
  limit: number;
  offset: number;
  businessDate: string;
}

export interface DeletedOrderResponse {
  id: string;
  deleted: true;
}

export interface CleanupHistoryResponse {
  deletedCount: number;
}
