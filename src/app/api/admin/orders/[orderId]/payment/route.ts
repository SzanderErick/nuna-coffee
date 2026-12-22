import { requireAdmin } from '@/lib/api/auth';
import { logEvent } from '@/lib/api/log';
import { handleApiError, jsonOk } from '@/lib/api/response';
import { parseJsonBody, parseWithSchema } from '@/lib/api/validation';
import { orderPaymentUpdateSchema } from '@/modules/admin-orders/admin-orders.schemas';
import { updateAdminOrderPayment } from '@/modules/admin-orders/admin-orders.service';

export const dynamic = 'force-dynamic';

export async function PATCH(request: Request, context: { params: Promise<{ orderId: string }> }) {
  try {
    const admin = await requireAdmin();
    const { orderId } = await context.params;
    const body = await parseJsonBody(request);
    const input = parseWithSchema(orderPaymentUpdateSchema, body);
    const { previousPaymentStatus, order } = await updateAdminOrderPayment(
      admin,
      orderId,
      input.paymentStatus,
    );
    logEvent('info', 'admin_order_payment_updated', {
      orderId,
      orderNumber: order.orderNumber,
      fromPaymentStatus: previousPaymentStatus,
      toPaymentStatus: input.paymentStatus,
      adminId: admin.id,
    });
    return jsonOk(order);
  } catch (error) {
    return handleApiError(error);
  }
}
