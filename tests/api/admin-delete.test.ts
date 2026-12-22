// @vitest-environment node
import { beforeEach, describe, expect, it } from 'vitest';
import { DELETE as deleteCategoryAlias } from '@/app/api/admin/categories/[id]/route';
import { DELETE as deleteProductAlias } from '@/app/api/admin/products/[id]/route';
import { DELETE as deleteGroupAlias } from '@/app/api/admin/option-groups/[id]/route';
import { DELETE as deleteOptionAlias } from '@/app/api/admin/options/[id]/route';
import { resetRateLimits } from '@/lib/api/rate-limit';
import { handleApiError } from '@/lib/api/response';
import { AppError } from '@/lib/domain/errors';

const ENV_KEYS = ['NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_ANON_KEY', 'SUPABASE_SERVICE_ROLE_KEY'];
const ID = '88888888-8888-4888-8888-888888888888';

describe('admin delete alias endpoints and category conflict error', () => {
  beforeEach(() => {
    resetRateLimits();
    for (const key of ENV_KEYS) delete process.env[key];
  });

  it('protects all delete alias endpoints with 401 UNAUTHENTICATED', async () => {
    const routes = [
      [deleteCategoryAlias, 'categories'],
      [deleteProductAlias, 'products'],
      [deleteGroupAlias, 'option-groups'],
      [deleteOptionAlias, 'options'],
    ] as const;

    for (const [handler, segment] of routes) {
      const response = await handler(
        new Request(`http://localhost:3000/api/admin/${segment}/${ID}`, { method: 'DELETE' }),
        { params: Promise.resolve({ id: ID }) },
      );
      expect(response.status).toBe(401);
      expect((await response.json()).error.code).toBe('UNAUTHENTICATED');
    }
  });

  it('maps CATEGORY_HAS_PRODUCTS to HTTP 409 with the required Spanish message', async () => {
    const response = handleApiError(new AppError('CATEGORY_HAS_PRODUCTS'));
    expect(response.status).toBe(409);
    const body = await response.json();
    expect(body.error).toEqual({
      code: 'CATEGORY_HAS_PRODUCTS',
      message:
        'No se puede eliminar la categoría porque tiene productos asociados. Elimínalos o muévelos primero.',
    });
  });
});
