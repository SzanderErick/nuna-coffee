import type { FulfillmentType, PaymentMethod, PaymentStatus } from '@/lib/supabase/types';

export interface OrderItemOptionSnapshot {
  id: string;
  optionId: string | null;
  optionName: string;
  priceDeltaCents: number;
}

export interface OrderItemSnapshot {
  id: string;
  productId: string | null;
  productName: string;
  unitPriceCents: number;
  quantity: number;
  lineTotalCents: number;
  notes: string | null;
  options: OrderItemOptionSnapshot[];
}

export interface OrderStatusEventPublic {
  id: string;
  fromStatus: 'RECEIVED' | 'PREPARING' | 'READY' | 'COMPLETED' | 'CANCELLED' | null;
  toStatus: 'RECEIVED' | 'PREPARING' | 'READY' | 'COMPLETED' | 'CANCELLED';
  reason: string | null;
  createdAt: string;
}

export interface OrderPublic {
  id: string;
  orderNumber: string;
  customerName: string;
  storeWhatsappNumber: string;
  status: 'RECEIVED' | 'PREPARING' | 'READY' | 'COMPLETED' | 'CANCELLED';
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  fulfillmentType: FulfillmentType;
  pickupTime: string | null;
  deliveryReference: string | null;
  notes: string | null;
  currency: 'BOB';
  subtotalCents: number;
  totalCents: number;
  createdAt: string;
  updatedAt: string;
  statusUpdatedAt: string;
  items: OrderItemSnapshot[];
  statusEvents: OrderStatusEventPublic[];
}

export interface OrderCreatedResponse {
  id: string;
  orderNumber: string;
  status: 'RECEIVED';
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  fulfillmentType: FulfillmentType;
  pickupTime: string | null;
  deliveryReference: string | null;
  notes: string | null;
  currency: 'BOB';
  subtotalCents: number;
  totalCents: number;
  createdAt: string;
  updatedAt: string;
  statusUpdatedAt: string;
  items: OrderItemSnapshot[];
  statusEvents: OrderStatusEventPublic[];
  trackingToken: string;
  trackingUrl: string;
  whatsappUrl: string;
}
