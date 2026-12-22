import { getPublicMenu } from '@/modules/catalog/catalog.service';
import { handleApiError, jsonOk } from '@/lib/api/response';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const menu = await getPublicMenu();
    return jsonOk(menu);
  } catch (error) {
    return handleApiError(error);
  }
}
