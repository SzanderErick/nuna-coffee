import { requireAdmin } from '@/lib/api/auth';
import { logEvent } from '@/lib/api/log';
import { handleApiError, jsonOk } from '@/lib/api/response';
import { deleteOption } from '@/modules/admin-menu/admin-menu.service';

export const dynamic = 'force-dynamic';

/** Alias endpoint for deleting an individual option. */
export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireAdmin();
    const { id } = await context.params;
    const result = await deleteOption(id);
    logEvent('info', 'admin_menu_option_deleted', { adminId: admin.id, optionId: id });
    return jsonOk(result);
  } catch (error) {
    return handleApiError(error);
  }
}
