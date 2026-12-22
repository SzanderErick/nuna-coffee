import { requireAdmin } from '@/lib/api/auth';
import { logEvent } from '@/lib/api/log';
import { handleApiError, jsonOk } from '@/lib/api/response';
import { parseJsonBody, parseWithSchema } from '@/lib/api/validation';
import { orderPickupTimeUpdateSchema } from '@/modules/admin-orders/admin-orders.schemas';
import { updateAdminOrderPickupTime } from '@/modules/admin-orders/admin-orders.service';

export const dynamic = 'force-dynamic';

export async function PATCH(request: Request, context: { params: Promise<{ orderId: string }> }) {
  try {
    const admin = await requireAdmin();
    const { orderId } = await context.params;
    const input = parseWithSchema(orderPickupTimeUpdateSchema, await parseJsonBody(request));
    const order = await updateAdminOrderPickupTime(orderId, input.pickupTime);
    logEvent('info', 'admin_order_pickup_time_updated', {
      adminId: admin.id,
      orderId,
      orderNumber: order.orderNumber,
      pickupTime: input.pickupTime,
    });
    return jsonOk(order);
  } catch (error) {
    return handleApiError(error);
  }
}
