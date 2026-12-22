import { requireAdmin } from '@/lib/api/auth';
import { logEvent } from '@/lib/api/log';
import { handleApiError, jsonOk } from '@/lib/api/response';
import { parseJsonBody, parseWithSchema } from '@/lib/api/validation';
import { categoryUpdateSchema } from '@/modules/admin-menu/admin-menu.schemas';
import { archiveCategory, updateCategory } from '@/modules/admin-menu/admin-menu.service';

export const dynamic = 'force-dynamic';

export async function PATCH(request: Request, context: { params: Promise<{ categoryId: string }> }) {
  try {
    const admin = await requireAdmin();
    const { categoryId } = await context.params;
    const input = parseWithSchema(categoryUpdateSchema, await parseJsonBody(request));
    const category = await updateCategory(categoryId, input);
    logEvent('info', 'admin_menu_category_updated', { adminId: admin.id, categoryId });
    return jsonOk(category);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ categoryId: string }> }) {
  try {
    const admin = await requireAdmin();
    const { categoryId } = await context.params;
    const category = await archiveCategory(categoryId);
    logEvent('info', 'admin_menu_category_archived', { adminId: admin.id, categoryId });
    return jsonOk(category);
  } catch (error) {
    return handleApiError(error);
  }
}
