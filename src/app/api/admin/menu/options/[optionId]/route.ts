import { requireAdmin } from '@/lib/api/auth';
import { logEvent } from '@/lib/api/log';
import { handleApiError, jsonOk } from '@/lib/api/response';
import { parseJsonBody, parseWithSchema } from '@/lib/api/validation';
import { optionUpdateSchema } from '@/modules/admin-menu/admin-menu.schemas';
import { archiveOption, updateOption } from '@/modules/admin-menu/admin-menu.service';

export const dynamic = 'force-dynamic';

export async function PATCH(request: Request, context: { params: Promise<{ optionId: string }> }) {
  try {
    const admin = await requireAdmin();
    const { optionId } = await context.params;
    const input = parseWithSchema(optionUpdateSchema, await parseJsonBody(request));
    const option = await updateOption(optionId, input);
    logEvent('info', 'admin_menu_option_updated', { adminId: admin.id, optionId });
    return jsonOk(option);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ optionId: string }> }) {
  try {
    const admin = await requireAdmin();
    const { optionId } = await context.params;
    const option = await archiveOption(optionId);
    logEvent('info', 'admin_menu_option_archived', { adminId: admin.id, optionId });
    return jsonOk(option);
  } catch (error) {
    return handleApiError(error);
  }
}
