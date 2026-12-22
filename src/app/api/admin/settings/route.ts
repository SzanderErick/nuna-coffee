import { requireAdmin } from '@/lib/api/auth';
import { handleApiError, jsonOk } from '@/lib/api/response';
import { parseJsonBody, parseWithSchema } from '@/lib/api/validation';
import { storeSettingsUpdateSchema } from '@/modules/admin-settings/admin-settings.schemas';
import { getAdminSettings, updateAdminSettings } from '@/modules/admin-settings/admin-settings.service';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await requireAdmin();
    const settings = await getAdminSettings();
    return jsonOk(settings);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const admin = await requireAdmin();
    const body = await parseJsonBody(request);
    const input = parseWithSchema(storeSettingsUpdateSchema, body);
    const settings = await updateAdminSettings(admin, input);
    return jsonOk(settings);
  } catch (error) {
    return handleApiError(error);
  }
}
