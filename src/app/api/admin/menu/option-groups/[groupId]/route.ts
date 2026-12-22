import { requireAdmin } from '@/lib/api/auth';
import { logEvent } from '@/lib/api/log';
import { handleApiError, jsonOk } from '@/lib/api/response';
import { parseJsonBody, parseWithSchema } from '@/lib/api/validation';
import { optionGroupUpdateSchema } from '@/modules/admin-menu/admin-menu.schemas';
import { archiveOptionGroup, updateOptionGroup } from '@/modules/admin-menu/admin-menu.service';

export const dynamic = 'force-dynamic';

export async function PATCH(request: Request, context: { params: Promise<{ groupId: string }> }) {
  try {
    const admin = await requireAdmin();
    const { groupId } = await context.params;
    const input = parseWithSchema(optionGroupUpdateSchema, await parseJsonBody(request));
    const group = await updateOptionGroup(groupId, input);
    logEvent('info', 'admin_menu_option_group_updated', { adminId: admin.id, groupId });
    return jsonOk(group);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ groupId: string }> }) {
  try {
    const admin = await requireAdmin();
    const { groupId } = await context.params;
    const group = await archiveOptionGroup(groupId);
    logEvent('info', 'admin_menu_option_group_archived', { adminId: admin.id, groupId });
    return jsonOk(group);
  } catch (error) {
    return handleApiError(error);
  }
}
