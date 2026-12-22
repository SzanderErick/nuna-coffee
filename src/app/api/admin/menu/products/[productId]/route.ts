import { requireAdmin } from '@/lib/api/auth';
import { logEvent } from '@/lib/api/log';
import { handleApiError, jsonOk } from '@/lib/api/response';
import { parseJsonBody, parseWithSchema } from '@/lib/api/validation';
import { productUpdateSchema } from '@/modules/admin-menu/admin-menu.schemas';
import { archiveProduct, updateProduct } from '@/modules/admin-menu/admin-menu.service';

export const dynamic = 'force-dynamic';

export async function PATCH(request: Request, context: { params: Promise<{ productId: string }> }) {
  try {
    const admin = await requireAdmin();
    const { productId } = await context.params;
    const input = parseWithSchema(productUpdateSchema, await parseJsonBody(request));
    const product = await updateProduct(productId, input);
    logEvent('info', 'admin_menu_product_updated', { adminId: admin.id, productId });
    return jsonOk(product);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ productId: string }> }) {
  try {
    const admin = await requireAdmin();
    const { productId } = await context.params;
    const product = await archiveProduct(productId);
    logEvent('info', 'admin_menu_product_archived', { adminId: admin.id, productId });
    return jsonOk(product);
  } catch (error) {
    return handleApiError(error);
  }
}
