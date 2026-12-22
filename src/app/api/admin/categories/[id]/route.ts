import { requireAdmin } from '@/lib/api/auth';
import { logEvent } from '@/lib/api/log';
import { handleApiError, jsonOk } from '@/lib/api/response';
import { deleteCategory } from '@/modules/admin-menu/admin-menu.service';

export const dynamic = 'force-dynamic';

/**
 * Alias endpoint for deleting a category. Returns 409 CATEGORY_HAS_PRODUCTS when
 * products still reference this category (products.category_id ON DELETE RESTRICT).
 */
export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireAdmin();
    const { id } = await context.params;
    const result = await deleteCategory(id);
    logEvent('info', 'admin_menu_category_deleted', { adminId: admin.id, categoryId: id });
    return jsonOk(result);
  } catch (error) {
    return handleApiError(error);
  }
}
