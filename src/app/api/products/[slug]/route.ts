import { getPublicProductBySlug } from '@/modules/catalog/catalog.service';
import { handleApiError, jsonOk } from '@/lib/api/response';

export const dynamic = 'force-dynamic';

export async function GET(_request: Request, context: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await context.params;
    const product = await getPublicProductBySlug(slug);
    return jsonOk(product);
  } catch (error) {
    return handleApiError(error);
  }
}
