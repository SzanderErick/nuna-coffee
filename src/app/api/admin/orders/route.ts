import { requireAdmin } from '@/lib/api/auth';
import { handleApiError, jsonOk } from '@/lib/api/response';
import { parseWithSchema } from '@/lib/api/validation';
import { adminOrderListQuerySchema } from '@/modules/admin-orders/admin-orders.schemas';
import { listAdminOrders } from '@/modules/admin-orders/admin-orders.service';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    await requireAdmin();
    const url = new URL(request.url);
    const raw = Object.fromEntries(url.searchParams.entries());
    const query = parseWithSchema(adminOrderListQuerySchema, raw);
    const result = await listAdminOrders(query);
    return jsonOk(result);
  } catch (error) {
    return handleApiError(error);
  }
}
