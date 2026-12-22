import { requireAdmin } from '@/lib/api/auth';
import { logEvent } from '@/lib/api/log';
import { handleApiError, jsonOk } from '@/lib/api/response';
import { parseJsonBody, parseWithSchema } from '@/lib/api/validation';
import { optionCreateSchema } from '@/modules/admin-menu/admin-menu.schemas';
import { createOption } from '@/modules/admin-menu/admin-menu.service';

export const dynamic = 'force-dynamic';

export async function POST(request: Request, context: { params: Promise<{ groupId: string }> }) {
  try {
    const admin = await requireAdmin();
    const { groupId } = await context.params;
    const input = parseWithSchema(optionCreateSchema, await parseJsonBody(request));
    const option = await createOption(groupId, input);
    logEvent('info', 'admin_menu_option_created', { adminId: admin.id, groupId, optionId: option.id });
    return jsonOk(option, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
