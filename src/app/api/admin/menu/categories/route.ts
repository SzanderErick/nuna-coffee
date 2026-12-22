import { requireAdmin } from '@/lib/api/auth';
import { logEvent } from '@/lib/api/log';
import { handleApiError, jsonOk } from '@/lib/api/response';
import { parseJsonBody, parseWithSchema } from '@/lib/api/validation';
import { categoryCreateSchema } from '@/modules/admin-menu/admin-menu.schemas';
import { createCategory } from '@/modules/admin-menu/admin-menu.service';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const admin = await requireAdmin();
    const input = parseWithSchema(categoryCreateSchema, await parseJsonBody(request));
    const category = await createCategory(input);
    logEvent('info', 'admin_menu_category_created', { adminId: admin.id, categoryId: category.id });
    return jsonOk(category, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
