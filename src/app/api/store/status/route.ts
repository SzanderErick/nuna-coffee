import { getPublicStoreStatus } from '@/modules/catalog/catalog.service';
import { handleApiError, jsonOk } from '@/lib/api/response';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const status = await getPublicStoreStatus();
    return jsonOk(status);
  } catch (error) {
    return handleApiError(error);
  }
}
