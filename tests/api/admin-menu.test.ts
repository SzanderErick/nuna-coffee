// @vitest-environment node
import { beforeEach, describe, expect, it } from 'vitest';
import { GET as adminMenuGet } from '@/app/api/admin/menu/route';
import { POST as createCategoryPost } from '@/app/api/admin/menu/categories/route';
import { resetRateLimits } from '@/lib/api/rate-limit';
import {
  assertValidImageUrl,
  assertValidOptionDefault,
  assertValidOptionGroupRules,
} from '@/lib/domain/menu-rules';
import {
  categoryCreateSchema,
  optionCreateSchema,
  productCreateSchema,
} from '@/modules/admin-menu/admin-menu.schemas';

const ENV_KEYS = ['NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_ANON_KEY', 'SUPABASE_SERVICE_ROLE_KEY'];

describe('admin menu API guards, rules, and schemas', () => {
  beforeEach(() => {
    resetRateLimits();
    for (const key of ENV_KEYS) delete process.env[key];
  });

  it('protects admin menu endpoints with 401 UNAUTHENTICATED', async () => {
    const menuResponse = await adminMenuGet();
    expect(menuResponse.status).toBe(401);
    expect((await menuResponse.json()).error.code).toBe('UNAUTHENTICATED');

    const createResponse = await createCategoryPost(
      new Request('http://localhost:3000/api/admin/menu/categories', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ name: 'Temporada', slug: 'temporada' }),
      }),
    );
    expect(createResponse.status).toBe(401);
  });

  it('enforces OptionGroup selection rules', () => {
    expect(() =>
      assertValidOptionGroupRules({ selectionType: 'SINGLE', isRequired: true, minSelections: 1, maxSelections: 1 }),
    ).not.toThrow();
    expect(() =>
      assertValidOptionGroupRules({ selectionType: 'SINGLE', isRequired: false, minSelections: 0, maxSelections: 1 }),
    ).not.toThrow();
    expect(() =>
      assertValidOptionGroupRules({ selectionType: 'MULTI', isRequired: false, minSelections: 0, maxSelections: 2 }),
    ).not.toThrow();
    expect(() =>
      assertValidOptionGroupRules({ selectionType: 'SINGLE', isRequired: true, minSelections: 1, maxSelections: 2 }),
    ).toThrowError(expect.objectContaining({ code: 'INVALID_SELECTION_RULES' }));
    expect(() =>
      assertValidOptionGroupRules({ selectionType: 'MULTI', isRequired: true, minSelections: 0, maxSelections: 2 }),
    ).toThrowError(expect.objectContaining({ code: 'INVALID_SELECTION_RULES' }));
    expect(() =>
      assertValidOptionGroupRules({ selectionType: 'MULTI', isRequired: false, minSelections: 3, maxSelections: 2 }),
    ).toThrowError(expect.objectContaining({ code: 'INVALID_SELECTION_RULES' }));
    expect(() =>
      assertValidOptionGroupRules({ selectionType: 'SINGLE', isRequired: false, minSelections: 1, maxSelections: 1 }),
    ).toThrowError(expect.objectContaining({ code: 'INVALID_SELECTION_RULES' }));
  });

  it('enforces default option and image URL rules', () => {
    expect(() => assertValidOptionDefault('SINGLE', true, 0)).not.toThrow();
    expect(() => assertValidOptionDefault('SINGLE', false, 5)).not.toThrow();
    expect(() => assertValidOptionDefault('MULTI', true, 0)).toThrowError(
      expect.objectContaining({ code: 'INVALID_DEFAULT_OPTION' }),
    );
    expect(() => assertValidOptionDefault('SINGLE', true, 1)).toThrowError(
      expect.objectContaining({ code: 'DEFAULT_OPTION_CONFLICT' }),
    );
    expect(() => assertValidImageUrl('https://cdn.example.com/latte.png')).not.toThrow();
    expect(() => assertValidImageUrl(null)).not.toThrow();
    expect(() => assertValidImageUrl('javascript:alert(1)')).toThrowError(
      expect.objectContaining({ code: 'INVALID_IMAGE_URL' }),
    );
    expect(() => assertValidImageUrl('ftp://example.com/a.png')).toThrowError(
      expect.objectContaining({ code: 'INVALID_IMAGE_URL' }),
    );
  });

  it('validates category, option, and product payload schemas', () => {
    expect(categoryCreateSchema.safeParse({ name: 'Temporada', slug: 'temporada' }).success).toBe(true);
    expect(categoryCreateSchema.safeParse({ name: '', slug: 'temporada' }).success).toBe(false);
    expect(categoryCreateSchema.safeParse({ name: 'X', slug: 'Temporada' }).success).toBe(false);

    expect(optionCreateSchema.safeParse({ name: 'Grande', priceDeltaCents: 500 }).success).toBe(true);
    expect(optionCreateSchema.safeParse({ name: 'Grande', priceDeltaCents: -1 }).success).toBe(false);

    const baseProduct = {
      categoryId: '11111111-1111-4111-8111-111111111111',
      name: 'Latte de avena',
      slug: 'latte-de-avena',
      basePriceCents: 2800,
    };
    expect(productCreateSchema.safeParse(baseProduct).success).toBe(true);
    expect(productCreateSchema.safeParse({ ...baseProduct, basePriceCents: 99 }).success).toBe(false);
    expect(productCreateSchema.safeParse({ ...baseProduct, basePriceCents: 1000001 }).success).toBe(false);
    expect(productCreateSchema.safeParse({ ...baseProduct, slug: 'Latte De Avena' }).success).toBe(false);
    expect(productCreateSchema.safeParse({ ...baseProduct, description: 'x'.repeat(301) }).success).toBe(false);
    expect(
      productCreateSchema.safeParse({
        ...baseProduct,
        optionGroups: [
          {
            name: 'Tamaño',
            selectionType: 'SINGLE',
            isRequired: true,
            minSelections: 1,
            maxSelections: 1,
            options: [{ name: 'Regular', priceDeltaCents: 0, isDefault: true }],
          },
        ],
      }).success,
    ).toBe(true);
  });
});
