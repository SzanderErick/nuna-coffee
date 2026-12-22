import { requireAdmin } from '@/lib/api/auth';
import { logEvent } from '@/lib/api/log';
import { handleApiError, jsonOk } from '@/lib/api/response';
import { parseJsonBody, parseWithSchema } from '@/lib/api/validation';
import { availabilityUpdateSchema } from '@/modules/admin-menu/admin-menu.schemas';
import { updateProductAvailability } from '@/modules/admin-menu/admin-menu.service';

export const dynamic = 'force-dynamic';

export async function PATCH(request: Request, context: { params: Promise<{ productId: string }> }) {
  try {
    const admin = await requireAdmin();
    const { productId } = await context.params;
    const input = parseWithSchema(availabilityUpdateSchema, await parseJsonBody(request));
    const result = await updateProductAvailability(productId, input.isAvailable);
    logEvent('info', 'admin_menu_product_availability_updated', {
      adminId: admin.id,
      productId,
      isAvailable: result.isAvailable,
    });
    return jsonOk(result);
  } catch (error) {
    return handleApiError(error);
  }
}
