import { requireAdmin } from '@/lib/api/auth';
import { logEvent } from '@/lib/api/log';
import { handleApiError, jsonOk } from '@/lib/api/response';
import { deleteProduct } from '@/modules/admin-menu/admin-menu.service';

export const dynamic = 'force-dynamic';

/**
 * Alias endpoint for deleting a product. Option groups/options cascade and
 * order_items.product_id becomes NULL while snapshots remain intact.
 */
export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireAdmin();
    const { id } = await context.params;
    const result = await deleteProduct(id);
    logEvent('info', 'admin_menu_product_deleted', { adminId: admin.id, productId: id });
    return jsonOk(result);
  } catch (error) {
    return handleApiError(error);
  }
}
