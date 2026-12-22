import { getSupabaseAdmin } from '@/lib/supabase/admin';
import { withStoreControls } from '@/lib/supabase/store-controls';
import type {
  CategoryRow,
  OptionGroupRow,
  OptionRow,
  OrderItemOptionRow,
  OrderItemRow,
  OrderRow,
  OrderStatusEventRow,
  ProductRow,
  StoreSettingsRow,
} from '@/lib/supabase/types';

export interface OrderableMenuRows {
  categories: CategoryRow[];
  products: ProductRow[];
  optionGroups: OptionGroupRow[];
  options: OptionRow[];
}

export interface CreateOrderRpcResult {
  id: string;
  orderNumber: string;
  createdAt: string;
  updatedAt: string;
  statusUpdatedAt: string;
}

export async function fetchStoreSettingsForOrder(): Promise<StoreSettingsRow> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('store_settings')
    .select('*')
    .eq('id', 1)
    .maybeSingle();
  if (error || !data) throw new Error('store_settings_unavailable');
  return withStoreControls(data as StoreSettingsRow);
}

export async function fetchOrderableMenuRows(): Promise<OrderableMenuRows> {
  const supabase = getSupabaseAdmin();
  const [categoriesRes, productsRes, groupsRes, optionsRes] = await Promise.all([
    supabase.from('categories').select('*').eq('is_active', true),
    supabase.from('products').select('*').eq('is_active', true),
    supabase.from('option_groups').select('*').eq('is_active', true),
    supabase.from('options').select('*').eq('is_active', true),
  ]);
  if (categoriesRes.error || productsRes.error || groupsRes.error || optionsRes.error) {
    throw new Error('menu_unavailable');
  }
  return {
    categories: (categoriesRes.data ?? []) as CategoryRow[],
    products: (productsRes.data ?? []) as ProductRow[],
    optionGroups: (groupsRes.data ?? []) as OptionGroupRow[],
    options: (optionsRes.data ?? []) as OptionRow[],
  };
}

export async function createOrderAtomic(
  payload: Record<string, unknown>,
): Promise<CreateOrderRpcResult> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.rpc('create_order', { p_payload: payload });
  if (error || !data) {
    throw new Error(error?.message ?? 'create_order_failed');
  }
  const result = (typeof data === 'string' ? JSON.parse(data) : data) as CreateOrderRpcResult;
  if (!result?.orderNumber || !result?.id) throw new Error('create_order_invalid_result');
  return result;
}

export interface OrderChildren {
  items: OrderItemRow[];
  optionsByItem: Map<string, OrderItemOptionRow[]>;
  events: OrderStatusEventRow[];
}

export async function fetchOrderItemsAndOptions(
  orderIds: string[],
): Promise<{ items: OrderItemRow[]; optionsByItem: Map<string, OrderItemOptionRow[]> }> {
  const supabase = getSupabaseAdmin();
  const optionsByItem = new Map<string, OrderItemOptionRow[]>();
  if (orderIds.length === 0) return { items: [], optionsByItem };

  const { data: itemsData, error: itemsError } = await supabase
    .from('order_items')
    .select('*')
    .in('order_id', orderIds)
    .order('created_at', { ascending: true })
    .order('id', { ascending: true });
  if (itemsError) throw new Error('order_items_unavailable');
  const items = (itemsData ?? []) as OrderItemRow[];
  const itemIds = items.map((item) => item.id);
  if (itemIds.length > 0) {
    const { data: optionsData, error: optionsError } = await supabase
      .from('order_item_options')
      .select('*')
      .in('order_item_id', itemIds)
      .order('id', { ascending: true });
    if (optionsError) throw new Error('order_item_options_unavailable');
    for (const option of (optionsData ?? []) as OrderItemOptionRow[]) {
      const list = optionsByItem.get(option.order_item_id) ?? [];
      list.push(option);
      optionsByItem.set(option.order_item_id, list);
    }
  }
  return { items, optionsByItem };
}

export async function fetchOrderStatusEvents(orderId: string): Promise<OrderStatusEventRow[]> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('order_status_events')
    .select('*')
    .eq('order_id', orderId)
    .order('created_at', { ascending: true })
    .order('id', { ascending: true });
  if (error) throw new Error('order_events_unavailable');
  return (data ?? []) as OrderStatusEventRow[];
}

export async function fetchOrderByTrackingToken(token: string): Promise<OrderRow | null> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .eq('tracking_token', token)
    .maybeSingle();
  if (error) throw new Error('order_lookup_failed');
  return (data as OrderRow | null) ?? null;
}

export async function fetchOrderChildren(orderId: string): Promise<OrderChildren> {
  const { items, optionsByItem } = await fetchOrderItemsAndOptions([orderId]);
  const events = await fetchOrderStatusEvents(orderId);
  return { items, optionsByItem, events };
}
