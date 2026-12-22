import { requireAdmin } from '@/lib/api/auth';
import { logEvent } from '@/lib/api/log';
import { handleApiError, jsonOk } from '@/lib/api/response';
import { parseJsonBody, parseWithSchema } from '@/lib/api/validation';
import { productCreateSchema } from '@/modules/admin-menu/admin-menu.schemas';
import { createProduct } from '@/modules/admin-menu/admin-menu.service';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const admin = await requireAdmin();
    const input = parseWithSchema(productCreateSchema, await parseJsonBody(request));
    const product = await createProduct(input);
    logEvent('info', 'admin_menu_product_created', { adminId: admin.id, productId: product.id });
    return jsonOk(product, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
