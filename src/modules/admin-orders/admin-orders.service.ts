import { AppError } from '@/lib/domain/errors';
import {
  validateOrderTransition,
  validatePaymentStatusChange,
  assertOrderHistoryDeletable,
  isOrderHistoryDeletable,
  ACTIVE_ORDER_STATUSES,
} from '@/lib/domain/state-machine';
import { getBusinessDateIso } from '@/lib/domain/time';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import { createProofSignedUrl, PAYMENT_PROOFS_BUCKET } from '@/lib/supabase/storage';
import type {
  OrderItemOptionRow,
  OrderItemRow,
  OrderRow,
  OrderStatus,
  OrderStatusEventRow,
} from '@/lib/supabase/types';
import { toOrderItemSnapshots } from '@/modules/ordering/order.mappers';
import type { AdminUser } from '@/lib/api/auth';
import {
  fetchOrderChildren,
  fetchOrderItemsAndOptions,
} from '@/modules/ordering/orders.repository';
import type {
  AdminOrderDetail,
  AdminOrderListResponse,
  AdminOrderStatusEvent,
  AdminOrderSummary,
  CleanupHistoryResponse,
  DeletedOrderResponse,
} from './admin-orders.types';
import type { AdminOrderListQuery } from './admin-orders.schemas';

const HISTORY_STATUSES: OrderStatus[] = ['COMPLETED', 'CANCELLED'];
const PROOF_URL_TTL_SECONDS = 600;

function mapSummary(
  order: OrderRow,
  items: OrderItemRow[],
  optionsByItem: Map<string, OrderItemOptionRow[]>,
): AdminOrderSummary {
  return {
    id: order.id,
    orderNumber: order.order_number,
    status: order.status,
    paymentMethod: order.payment_method,
    paymentStatus: order.payment_status,
    fulfillmentType: order.fulfillment_type,
    pickupTime: order.pickup_time,
    deliveryReference: order.delivery_reference,
    notes: order.notes,
    customerName: order.customer_name,
    customerPhone: order.customer_phone,
    currency: 'BOB',
    subtotalCents: order.subtotal_cents,
    totalCents: order.total_cents,
    hasPaymentProof: Boolean(order.payment_proof_path),
    createdAt: order.created_at,
    updatedAt: order.updated_at,
    statusUpdatedAt: order.status_updated_at,
    items: toOrderItemSnapshots(items, optionsByItem),
  };
}

function mapEvents(events: OrderStatusEventRow[]): AdminOrderStatusEvent[] {
  return events.map((event) => ({
    id: event.id,
    fromStatus: event.from_status,
    toStatus: event.to_status,
    reason: event.reason,
    changedByAuthUserId: event.changed_by_auth_user_id,
    changedByEmail: event.changed_by_email,
    createdAt: event.created_at,
  }));
}

export async function listAdminOrders(query: AdminOrderListQuery): Promise<AdminOrderListResponse> {
  const supabase = getSupabaseAdmin();
  const today = getBusinessDateIso(new Date());
  const isHistory = query.view === 'history';
  const effectiveDate = isHistory ? (query.date ?? today) : today;

  let statuses: OrderStatus[];
  if (query.status) {
    statuses = [query.status];
  } else {
    statuses = isHistory ? HISTORY_STATUSES : ACTIVE_ORDER_STATUSES;
  }

  const { data, error } = await supabase.from('orders').select('*').in('status', statuses);
  if (error) throw new AppError('INTERNAL_ERROR');
  let orders = (data ?? []) as OrderRow[];

  orders.sort((a, b) => {
    if (isHistory) {
      const byUpdated = new Date(b.status_updated_at).getTime() - new Date(a.status_updated_at).getTime();
      if (byUpdated !== 0) return byUpdated;
      return b.order_number.localeCompare(a.order_number);
    }
    const byCreated = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
    if (byCreated !== 0) return byCreated;
    return a.order_number.localeCompare(b.order_number);
  });

  if (isHistory) {
    orders = orders.filter(
      (order) => getBusinessDateIso(new Date(order.status_updated_at)) === effectiveDate,
    );
  }

  const total = orders.length;
  const page = orders.slice(query.offset, query.offset + query.limit);
  let items: OrderItemRow[] = [];
  let optionsByItem = new Map<string, OrderItemOptionRow[]>();
  if (page.length > 0) {
    try {
      const children = await fetchOrderItemsAndOptions(page.map((order) => order.id));
      items = children.items;
      optionsByItem = children.optionsByItem;
    } catch {
      throw new AppError('INTERNAL_ERROR');
    }
  }
  const itemsByOrder = new Map<string, OrderItemRow[]>();
  for (const item of items) {
    const list = itemsByOrder.get(item.order_id) ?? [];
    list.push(item);
    itemsByOrder.set(item.order_id, list);
  }

  return {
    orders: page.map((order) => mapSummary(order, itemsByOrder.get(order.id) ?? [], optionsByItem)),
    total,
    limit: query.limit,
    offset: query.offset,
    businessDate: effectiveDate,
  };
}

async function fetchOrderRow(orderId: string): Promise<OrderRow> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.from('orders').select('*').eq('id', orderId).maybeSingle();
  if (error) {
    if (error.code === '22P02') throw new AppError('ORDER_NOT_FOUND');
    throw new AppError('INTERNAL_ERROR');
  }
  if (!data) throw new AppError('ORDER_NOT_FOUND');
  return data as OrderRow;
}

export async function getAdminOrder(orderId: string): Promise<AdminOrderDetail> {
  if (!/^[0-9a-fA-F-]{36}$/.test(orderId)) {
    throw new AppError('ORDER_NOT_FOUND');
  }
  const order = await fetchOrderRow(orderId);
  let children;
  try {
    children = await fetchOrderChildren(order.id);
  } catch {
    throw new AppError('INTERNAL_ERROR');
  }
  const paymentProofUrl = order.payment_proof_path
    ? await createProofSignedUrl(order.payment_proof_path, PROOF_URL_TTL_SECONDS)
    : null;
  return {
    ...mapSummary(order, children.items, children.optionsByItem),
    paymentProofUrl,
    paymentProofMimeType: order.payment_proof_mime_type,
    paymentProofSizeBytes: order.payment_proof_size_bytes,
    paymentProofUploadedAt: order.payment_proof_uploaded_at,
    statusEvents: mapEvents(children.events),
  };
}

export async function updateAdminOrderStatus(
  admin: AdminUser,
  orderId: string,
  toStatus: 'PREPARING' | 'READY' | 'COMPLETED' | 'CANCELLED',
  rawReason: string | null | undefined,
): Promise<{ fromStatus: OrderStatus; order: AdminOrderDetail }> {
  const order = await fetchOrderRow(orderId);
  const validated = validateOrderTransition(order.status, toStatus, rawReason);
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.rpc('transition_order', {
    p_order_id: orderId,
    p_to_status: toStatus,
    p_reason: validated.reason,
    p_admin_id: admin.id,
    p_admin_email: admin.email,
  });
  if (error) {
    throw new AppError('INTERNAL_ERROR');
  }
  const result = (typeof data === 'string' ? JSON.parse(data) : data) as {
    status?: string;
    currentStatus?: OrderStatus;
  };
  if (result?.status === 'not_found') throw new AppError('ORDER_NOT_FOUND');
  if (result?.status === 'invalid_transition') {
    throw new AppError('INVALID_TRANSITION', undefined, {
      details: { currentStatus: result.currentStatus, requestedStatus: toStatus },
    });
  }
  if (result?.status === 'validation_error') {
    throw new AppError('VALIDATION_ERROR', undefined, {
      fieldErrors: { reason: ['Motivo de cancelación inválido.'] },
    });
  }
  if (result?.status !== 'ok') throw new AppError('INTERNAL_ERROR');
  const updated = await getAdminOrder(orderId);
  return { fromStatus: order.status, order: updated };
}

export async function updateAdminOrderPayment(
  admin: AdminUser,
  orderId: string,
  nextPaymentStatus: 'PAID' | 'UNPAID',
): Promise<{ previousPaymentStatus: string; order: AdminOrderDetail }> {
  const order = await fetchOrderRow(orderId);
  const needsUpdate = validatePaymentStatusChange(order.status, order.payment_status, nextPaymentStatus);
  if (needsUpdate) {
    const supabase = getSupabaseAdmin();
    const { error } = await supabase
      .from('orders')
      .update({ payment_status: nextPaymentStatus, updated_at: new Date().toISOString() })
      .eq('id', orderId);
    if (error) throw new AppError('INTERNAL_ERROR');
  }
  const updated = await getAdminOrder(orderId);
  void admin;
  return { previousPaymentStatus: order.payment_status, order: updated };
}

/**
 * Deletes a payment proof from the private bucket. Failures are logged with
 * console.error but never block deleting the order history record.
 */
async function deletePaymentProofBestEffort(orderId: string, proofPath: string): Promise<void> {
  try {
    const supabase = getSupabaseAdmin();
    const { error } = await supabase.storage.from(PAYMENT_PROOFS_BUCKET).remove([proofPath]);
    if (error) {
      console.error('[admin-orders] No se pudo eliminar el comprobante de pago de Storage', {
        orderId,
        error: error.message,
      });
    }
  } catch (error) {
    console.error('[admin-orders] Error al eliminar el comprobante de pago de Storage', {
      orderId,
      errorName: error instanceof Error ? error.name : 'unknown',
    });
  }
}

/**
 * Permanently deletes a single order from history only when it is COMPLETED +
 * PAID or CANCELLED (active states are always rejected). Removes its private
 * payment proof first (best-effort) and relies on ON DELETE CASCADE for
 * order_items/order_item_options/order_status_events.
 */
export async function deleteCompletedPaidOrder(orderId: string): Promise<DeletedOrderResponse> {
  const order = await fetchOrderRow(orderId);
  assertOrderHistoryDeletable(order.status, order.payment_status);
  if (order.payment_proof_path) {
    await deletePaymentProofBestEffort(order.id, order.payment_proof_path);
  }
  const supabase = getSupabaseAdmin();
  const { error } = await supabase.from('orders').delete().eq('id', orderId);
  if (error) throw new AppError('INTERNAL_ERROR');
  return { id: orderId, deleted: true };
}

/**
 * Bulk deletes all eligible history orders: COMPLETED + PAID or CANCELLED.
 * Active orders (RECEIVED/PREPARING/READY) and COMPLETED orders that are not
 * PAID stay untouched. Payment proofs are removed best-effort before deletion.
 */
export async function cleanupCompletedPaidOrders(): Promise<CleanupHistoryResponse> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('orders')
    .select('id, status, payment_status, payment_proof_path')
    .in('status', ['COMPLETED', 'CANCELLED']);
  if (error) throw new AppError('INTERNAL_ERROR');
  const rows = (data ?? []) as Array<{
    id: string;
    status: 'COMPLETED' | 'CANCELLED';
    payment_status: 'UNPAID' | 'PAYMENT_SUBMITTED' | 'PAID';
    payment_proof_path: string | null;
  }>;
  const eligible = rows.filter((row) =>
    isOrderHistoryDeletable(row.status, row.payment_status),
  );
  if (eligible.length === 0) return { deletedCount: 0 };

  for (const row of eligible) {
    if (row.payment_proof_path) {
      await deletePaymentProofBestEffort(row.id, row.payment_proof_path);
    }
  }
  const ids = eligible.map((row) => row.id);
  const { error: deleteError } = await supabase.from('orders').delete().in('id', ids);
  if (deleteError) throw new AppError('INTERNAL_ERROR');
  return { deletedCount: ids.length };
}

/**
 * Admin confirms/edits the estimated pickup time for a PICKUP order.
 */
export async function updateAdminOrderPickupTime(
  orderId: string,
  pickupTime: string,
): Promise<AdminOrderDetail> {
  const order = await fetchOrderRow(orderId);
  if (order.fulfillment_type !== 'PICKUP') {
    throw new AppError('VALIDATION_ERROR', 'Solo los pedidos de recojo tienen hora de recojo.', {
      fieldErrors: { pickupTime: ['Solo los pedidos de recojo tienen hora de recojo.'] },
    });
  }
  const trimmed = pickupTime.trim();
  if (trimmed.length < 1 || trimmed.length > 40) {
    throw new AppError('VALIDATION_ERROR', undefined, {
      fieldErrors: { pickupTime: ['Ingresa una hora estimada de recojo (1 a 40 caracteres).'] },
    });
  }
  const supabase = getSupabaseAdmin();
  const { error } = await supabase
    .from('orders')
    .update({ pickup_time: trimmed, updated_at: new Date().toISOString() })
    .eq('id', orderId);
  if (error) throw new AppError('INTERNAL_ERROR');
  return getAdminOrder(orderId);
}
