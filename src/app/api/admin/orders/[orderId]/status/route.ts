import { requireAdmin } from '@/lib/api/auth';
import { logEvent } from '@/lib/api/log';
import { handleApiError, jsonOk } from '@/lib/api/response';
import { parseJsonBody, parseWithSchema } from '@/lib/api/validation';
import { orderStatusUpdateSchema } from '@/modules/admin-orders/admin-orders.schemas';
import { updateAdminOrderStatus } from '@/modules/admin-orders/admin-orders.service';

export const dynamic = 'force-dynamic';

export async function PATCH(request: Request, context: { params: Promise<{ orderId: string }> }) {
  try {
    const admin = await requireAdmin();
    const { orderId } = await context.params;
    const body = await parseJsonBody(request);
    const input = parseWithSchema(orderStatusUpdateSchema, body);
    const { fromStatus, order } = await updateAdminOrderStatus(
      admin,
      orderId,
      input.toStatus,
      input.reason,
    );
    logEvent('info', 'admin_order_status_changed', {
      orderId,
      orderNumber: order.orderNumber,
      fromStatus,
      toStatus: input.toStatus,
      adminId: admin.id,
    });
    return jsonOk(order);
  } catch (error) {
    return handleApiError(error);
  }
}
