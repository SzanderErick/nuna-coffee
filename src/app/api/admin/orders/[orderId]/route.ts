import { requireAdmin } from '@/lib/api/auth';
import { handleApiError, jsonOk } from '@/lib/api/response';
import { getAdminOrder } from '@/modules/admin-orders/admin-orders.service';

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
