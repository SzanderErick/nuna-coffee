export type SelectionType = 'SINGLE' | 'MULTI';
export type FulfillmentType = 'PICKUP' | 'DELIVERY';
export type PaymentMethod = 'CASH_ON_PICKUP' | 'QR';
export type PaymentStatus = 'UNPAID' | 'PAYMENT_SUBMITTED' | 'PAID';
export type OrderStatus = 'RECEIVED' | 'PREPARING' | 'READY' | 'COMPLETED' | 'CANCELLED';
export type OrderEventStatus = OrderStatus;

export interface CategoryRow {
  id: string;
  name: string;
  slug: string;
  display_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProductRow {
  id: string;
  category_id: string;
  name: string;
  slug: string;
  description: string | null;
  base_price_cents: number;
  image_url: string | null;
  display_order: number;
  is_available: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface OptionGroupRow {
  id: string;
  product_id: string;
  name: string;
  selection_type: SelectionType;
  is_required: boolean;
  min_selections: number;
  max_selections: number;
  display_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface OptionRow {
  id: string;
  option_group_id: string;
  name: string;
  price_delta_cents: number;
  is_default: boolean;
  is_available: boolean;
  is_active: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface StoreSettingsRow {
  id: number;
  store_name: string;
  address: string;
  whatsapp_number: string;
  accepting_orders: boolean;
  store_status?: 'AUTO' | 'OPEN' | 'CLOSED' | null;
  business_hours?: unknown;
  test_mode_force_open?: boolean | null;
  delivery_enabled: boolean;
  delivery_enabled_at: string | null;
  payment_qr_image_path: string | null;
  payment_qr_image_url: string | null;
  payment_qr_updated_at: string | null;
  creator_name: string;
  creator_bio: string;
  updated_at: string;
  updated_by_auth_user_id: string | null;
}

export interface OrderRow {
  id: string;
  order_number: string;
  tracking_token: string;
  customer_name: string;
  customer_phone: string;
  fulfillment_type: FulfillmentType;
  pickup_time: string | null;
  delivery_reference: string | null;
  notes: string | null;
  status: OrderStatus;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  currency: string;
  subtotal_cents: number;
  total_cents: number;
  payment_proof_path: string | null;
  payment_proof_mime_type: string | null;
  payment_proof_size_bytes: number | null;
  payment_proof_uploaded_at: string | null;
  created_at: string;
  updated_at: string;
  status_updated_at: string;
}

export interface OrderItemRow {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name: string;
  unit_price_cents: number;
  quantity: number;
  line_total_cents: number;
  notes: string | null;
  created_at: string;
}

export interface OrderItemOptionRow {
  id: string;
  order_item_id: string;
  option_id: string | null;
  option_name: string;
  price_delta_cents: number;
}

export interface OrderStatusEventRow {
  id: string;
  order_id: string;
  from_status: OrderStatus | null;
  to_status: OrderStatus;
  reason: string | null;
  changed_by_auth_user_id: string | null;
  changed_by_email: string | null;
  created_at: string;
}

export interface PaymentQrRow {
  id: number;
  payment_qr_image_path: string | null;
  payment_qr_image_url: string | null;
  payment_qr_updated_at: string | null;
}
