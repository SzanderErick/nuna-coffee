import { AppError } from '@/lib/domain/errors';
import { requireAdmin } from '@/lib/api/auth';
import { handleApiError, jsonOk } from '@/lib/api/response';
import { uploadAdminPaymentQr } from '@/modules/admin-settings/admin-settings.service';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const admin = await requireAdmin();
    let form: FormData;
    try {
      form = await request.formData();
    } catch {
      throw new AppError('BAD_REQUEST');
    }
    const filePart = form.get('file');
    if (!(filePart instanceof File) || filePart.size === 0) {
      throw new AppError('PROOF_INVALID');
    }
    const result = await uploadAdminPaymentQr(admin, filePart);
    return jsonOk(result);
  } catch (error) {
    return handleApiError(error);
  }
}
