import { requireAdmin } from '@/lib/api/auth';
import { logEvent } from '@/lib/api/log';
import { handleApiError, jsonOk } from '@/lib/api/response';
import { deleteOptionGroup } from '@/modules/admin-menu/admin-menu.service';

export const dynamic = 'force-dynamic';

/** Alias endpoint for deleting an option group (its options cascade). */
export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireAdmin();
    const { id } = await context.params;
    const result = await deleteOptionGroup(id);
    logEvent('info', 'admin_menu_option_group_deleted', { adminId: admin.id, groupId: id });
    return jsonOk(result);
  } catch (error) {
    return handleApiError(error);
  }
}
