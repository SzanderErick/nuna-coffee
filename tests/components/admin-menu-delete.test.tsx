import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ApiError } from '@/lib/api/client';
import type { AdminMenuResponse } from '@/modules/admin-menu/admin-menu.types';

const iso = '2026-12-22T14:30:00.000Z';
const categoryId = '22222222-2222-4222-8222-222222222222';
const productId = '11111111-1111-4111-8111-111111111111';
const groupId = '33333333-3333-4333-8333-333333333333';
const optionId = '44444444-4444-4444-8444-444444444444';

const sampleMenu: AdminMenuResponse = {
  categories: [
    {
      id: categoryId,
      name: 'Calientes',
      slug: 'calientes',
      displayOrder: 1,
      isActive: true,
      createdAt: iso,
      updatedAt: iso,
      products: [
        {
          id: productId,
          categoryId,
          name: 'Latte',
          slug: 'latte',
          description: 'Espresso con leche vaporizada.',
          basePriceCents: 2000,
          imageUrl: null,
          displayOrder: 1,
          isAvailable: true,
          isActive: true,
          createdAt: iso,
          updatedAt: iso,
          optionGroups: [
            {
              id: groupId,
              productId,
              name: 'Tamaño',
              selectionType: 'SINGLE',
              isRequired: true,
              minSelections: 1,
              maxSelections: 1,
              displayOrder: 1,
              isActive: true,
              createdAt: iso,
              updatedAt: iso,
              options: [
                {
                  id: optionId,
                  optionGroupId: groupId,
                  name: 'Regular',
                  priceDeltaCents: 0,
                  isDefault: true,
                  isAvailable: true,
                  isActive: true,
                  displayOrder: 1,
                  createdAt: iso,
                  updatedAt: iso,
                },
              ],
            },
          ],
        },
      ],
    },
  ],
};

const mocks = vi.hoisted(() => ({
  invalidate: vi.fn(),
  deleteCategoryRequest: vi.fn(),
  deleteProductRequest: vi.fn(),
  deleteOptionGroupRequest: vi.fn(),
  deleteOptionRequest: vi.fn(),
  createCategoryRequest: vi.fn(),
  updateCategoryRequest: vi.fn(),
  createProductRequest: vi.fn(),
  updateProductRequest: vi.fn(),
  updateProductAvailabilityRequest: vi.fn(),
  createOptionGroupRequest: vi.fn(),
  updateOptionGroupRequest: vi.fn(),
  createOptionRequest: vi.fn(),
  updateOptionRequest: vi.fn(),
  updateOptionAvailabilityRequest: vi.fn(),
  uploadProductImageRequest: vi.fn(),
}));

vi.mock('@/modules/admin-menu/admin-menu.hooks', () => ({
  useAdminMenu: () => ({
    data: sampleMenu,
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useInvalidateAdminMenu: () => mocks.invalidate,
}));

vi.mock('@/modules/admin-menu/admin-menu.api', () => ({
  deleteCategoryRequest: mocks.deleteCategoryRequest,
  deleteProductRequest: mocks.deleteProductRequest,
  deleteOptionGroupRequest: mocks.deleteOptionGroupRequest,
  deleteOptionRequest: mocks.deleteOptionRequest,
  createCategoryRequest: mocks.createCategoryRequest,
  updateCategoryRequest: mocks.updateCategoryRequest,
  createProductRequest: mocks.createProductRequest,
  updateProductRequest: mocks.updateProductRequest,
  updateProductAvailabilityRequest: mocks.updateProductAvailabilityRequest,
  createOptionGroupRequest: mocks.createOptionGroupRequest,
  updateOptionGroupRequest: mocks.updateOptionGroupRequest,
  createOptionRequest: mocks.createOptionRequest,
  updateOptionRequest: mocks.updateOptionRequest,
  updateOptionAvailabilityRequest: mocks.updateOptionAvailabilityRequest,
  uploadProductImageRequest: mocks.uploadProductImageRequest,
}));

import { AdminMenuPage } from '@/modules/admin-menu/components/AdminMenuPage';

describe('AdminMenuPage delete actions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.invalidate.mockResolvedValue(undefined);
  });

  it('shows Eliminar next to Editar for category, product, option group, and option', () => {
    render(<AdminMenuPage />);
    expect(screen.getAllByRole('button', { name: 'Eliminar' })).toHaveLength(4);
    expect(screen.getAllByRole('button', { name: 'Editar' }).length).toBeGreaterThanOrEqual(4);
  });

  it('shows a confirmation dialog and displays the 409 category-with-products error clearly', async () => {
    const user = userEvent.setup();
    const errorMessage =
      'No se puede eliminar la categoría porque tiene productos asociados. Elimínalos o muévelos primero.';
    mocks.deleteCategoryRequest.mockRejectedValueOnce(
      new ApiError('CATEGORY_HAS_PRODUCTS', errorMessage, 409),
    );
    render(<AdminMenuPage />);

    const categorySection = screen.getByRole('heading', { name: 'Calientes' }).closest('section');
    expect(categorySection).not.toBeNull();
    await user.click(within(categorySection as HTMLElement).getAllByRole('button', { name: 'Eliminar' })[0]!);

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByRole('heading', { name: 'Confirmar eliminación' })).toBeInTheDocument();
    expect(within(dialog).getByText(/categoría «Calientes»/)).toBeInTheDocument();
    expect(within(dialog).getByText(/no se puede deshacer/i)).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: 'Eliminar' }));
    expect(await within(dialog).findByText(errorMessage)).toBeInTheDocument();
    expect(mocks.deleteCategoryRequest).toHaveBeenCalledWith(categoryId);
    expect(mocks.invalidate).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('deletes a product after confirmation, refreshes queries, and closes the dialog', async () => {
    const user = userEvent.setup();
    mocks.deleteProductRequest.mockResolvedValueOnce({ id: productId, deleted: true });
    render(<AdminMenuPage />);

    const productArticle = screen.getByRole('heading', { name: 'Latte' }).closest('article');
    expect(productArticle).not.toBeNull();
    await user.click(within(productArticle as HTMLElement).getAllByRole('button', { name: 'Eliminar' })[0]!);

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(/producto «Latte»/)).toBeInTheDocument();
    expect(within(dialog).getByText(/grupos de opciones y opciones/)).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Eliminar' }));

    await waitFor(() => expect(mocks.deleteProductRequest).toHaveBeenCalledWith(productId));
    await waitFor(() => expect(mocks.invalidate).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });
});
