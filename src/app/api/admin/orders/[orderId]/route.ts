import { requireAdmin } from '@/lib/api/auth';
import { logEvent } from '@/lib/api/log';
import { handleApiError, jsonOk } from '@/lib/api/response';
import {
  deleteCompletedPaidOrder,
  getAdminOrder,
} from '@/modules/admin-orders/admin-orders.service';

export const dynamic = 'force-dynamic';

export async function GET(_request: Request, context: { params: Promise<{ orderId: string }> }) {
  try {
    await requireAdmin();
    const { orderId } = await context.params;
    const order = await getAdminOrder(orderId);
    return jsonOk(order);
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * Permanently deletes a historical order only when status=COMPLETED and
 * payment_status=PAID. Active/unpaid/cancelled orders return 409.
 */
export async function DELETE(_request: Request, context: { params: Promise<{ orderId: string }> }) {
  try {
    const admin = await requireAdmin();
    const { orderId } = await context.params;
    const result = await deleteCompletedPaidOrder(orderId);
    logEvent('info', 'admin_order_history_deleted', { adminId: admin.id, orderId });
    return jsonOk(result);
  } catch (error) {
    return handleApiError(error);
  }
}
