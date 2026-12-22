import { requireAdmin } from '@/lib/api/auth';
import { logEvent } from '@/lib/api/log';
import { handleApiError, jsonOk } from '@/lib/api/response';
import { parseJsonBody, parseWithSchema } from '@/lib/api/validation';
import { optionGroupCreateSchema } from '@/modules/admin-menu/admin-menu.schemas';
import { createOptionGroup } from '@/modules/admin-menu/admin-menu.service';

export const dynamic = 'force-dynamic';

export async function POST(request: Request, context: { params: Promise<{ productId: string }> }) {
  try {
    const admin = await requireAdmin();
    const { productId } = await context.params;
    const input = parseWithSchema(optionGroupCreateSchema, await parseJsonBody(request));
    const group = await createOptionGroup(productId, input);
    logEvent('info', 'admin_menu_option_group_created', {
      adminId: admin.id,
      productId,
      groupId: group.id,
    });
    return jsonOk(group, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
