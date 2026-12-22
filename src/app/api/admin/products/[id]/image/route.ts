import { AppError } from '@/lib/domain/errors';
import { generateUuid } from '@/lib/domain/ids';
import { requireAdmin } from '@/lib/api/auth';
import { logEvent } from '@/lib/api/log';
import { handleApiError, jsonOk } from '@/lib/api/response';
import { updateProductImage } from '@/modules/admin-menu/admin-menu.service';

export const dynamic = 'force-dynamic';

/**
 * Uploads an already client-compressed product photo (WebP/JPEG/PNG, <= 5 MiB)
 * to the public `product-images` bucket and saves its public URL in products.image_url.
 */
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireAdmin();
    const { id } = await context.params;
    let form: FormData;
    try {
      form = await request.formData();
    } catch {
      throw new AppError('BAD_REQUEST');
    }
    const filePart = form.get('file');
    if (!(filePart instanceof File) || filePart.size === 0) {
      throw new AppError('PROOF_INVALID', 'Selecciona una imagen válida para el producto.');
    }
    const product = await updateProductImage(id, filePart, generateUuid());
    logEvent('info', 'admin_menu_product_image_updated', {
      adminId: admin.id,
      productId: id,
      bytes: filePart.size,
      mimeType: filePart.type,
    });
    return jsonOk(product);
  } catch (error) {
    return handleApiError(error);
  }
}
