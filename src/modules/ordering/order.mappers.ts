import type {
  OrderItemOptionRow,
  OrderItemRow,
  OrderRow,
  OrderStatusEventRow,
} from '@/lib/supabase/types';
import type {
  OrderItemSnapshot,
  OrderPublic,
  OrderStatusEventPublic,
} from './ordering.types';

export function toOrderItemSnapshots(
  items: OrderItemRow[],
  optionsByItem: Map<string, OrderItemOptionRow[]>,
): OrderItemSnapshot[] {
  return items.map((item) => ({
    id: item.id,
    productId: item.product_id,
    productName: item.product_name,
    unitPriceCents: item.unit_price_cents,
    quantity: item.quantity,
    lineTotalCents: item.line_total_cents,
    notes: item.notes,
    options: (optionsByItem.get(item.id) ?? []).map((option) => ({
      id: option.id,
      optionId: option.option_id,
      optionName: option.option_name,
      priceDeltaCents: option.price_delta_cents,
    })),
  }));
}

export function toPublicStatusEvents(events: OrderStatusEventRow[]): OrderStatusEventPublic[] {
  return events.map((event) => ({
    id: event.id,
    fromStatus: event.from_status,
    toStatus: event.to_status,
    reason: event.reason,
    createdAt: event.created_at,
  }));
}

/**
 * Public tracking projection. Exposes the order's customer name (needed for
 * the tracking WhatsApp message) and the public store WhatsApp number, while
 * excluding customer phone, payment proof path/URL, admin actor identity, and
 * webhook data.
 */
export function toOrderPublic(
  order: OrderRow,
  items: OrderItemRow[],
  optionsByItem: Map<string, OrderItemOptionRow[]>,
  events: OrderStatusEventRow[],
  storeWhatsappNumber: string,
): OrderPublic {
  return {
    id: order.id,
    orderNumber: order.order_number,
    customerName: order.customer_name,
    storeWhatsappNumber,
    status: order.status,
    paymentMethod: order.payment_method,
    paymentStatus: order.payment_status,
    fulfillmentType: order.fulfillment_type,
    pickupTime: order.pickup_time,
    deliveryReference: order.delivery_reference,
    notes: order.notes,
    currency: 'BOB',
    subtotalCents: order.subtotal_cents,
    totalCents: order.total_cents,
    createdAt: order.created_at,
    updatedAt: order.updated_at,
    statusUpdatedAt: order.status_updated_at,
    items: toOrderItemSnapshots(items, optionsByItem),
    statusEvents: toPublicStatusEvents(events),
  };
}
