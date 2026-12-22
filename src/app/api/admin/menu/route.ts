import { requireAdmin } from '@/lib/api/auth';
import { handleApiError, jsonOk } from '@/lib/api/response';
import { getAdminMenu } from '@/modules/admin-menu/admin-menu.service';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await requireAdmin();
    return jsonOk(await getAdminMenu());
  } catch (error) {
    return handleApiError(error);
  }
}
