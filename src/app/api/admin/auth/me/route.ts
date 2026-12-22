import { requireAdmin } from '@/lib/api/auth';
import { handleApiError, jsonOk } from '@/lib/api/response';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const admin = await requireAdmin();
    return jsonOk({ id: admin.id, email: admin.email });
  } catch (error) {
    return handleApiError(error);
  }
}
