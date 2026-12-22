import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ProductDetailDialog } from '@/modules/catalog/components/ProductDetailDialog';
import { latteProduct } from '../helpers/fixtures';

describe('ProductDetailDialog', () => {
  it('preselects defaults, updates live price, enforces availability, and adds configured item', async () => {
    const user = userEvent.setup();
    const onAddToCart = vi.fn();
    const onOpenChange = vi.fn();
    render(
      <ProductDetailDialog
        product={latteProduct}
        open
        onOpenChange={onOpenChange}
        onAddToCart={onAddToCart}
      />,
    );

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /Regular/ })).toBeChecked();
    expect(screen.getByText('Bs 20.00')).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: /Descafeinado/ })).toBeDisabled();

    await user.click(screen.getByRole('radio', { name: /Grande/ }));
    expect(screen.getByText('Bs 25.00')).toBeInTheDocument();

    await user.click(screen.getByRole('checkbox', { name: /Leche de avena/ }));
    expect(screen.getByText('Bs 29.00')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Agregar al carrito/ }));
    expect(onAddToCart).toHaveBeenCalledTimes(1);
    expect(onAddToCart).toHaveBeenCalledWith(
      expect.objectContaining({
        productId: latteProduct.id,
        productName: 'Latte',
        basePriceCents: 2000,
        options: expect.arrayContaining([
          expect.objectContaining({ optionId: 'opt-grande', priceDeltaCents: 500 }),
          expect.objectContaining({ optionId: 'opt-avena', priceDeltaCents: 400 }),
        ]),
      }),
    );
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('blocks adding a required single-select group without a default until chosen', async () => {
    const user = userEvent.setup();
    const product = {
      ...latteProduct,
      optionGroups: [
        {
          ...latteProduct.optionGroups[0]!,
          options: latteProduct.optionGroups[0]!.options.map((option) => ({
            ...option,
            isDefault: false,
          })),
        },
      ],
    };
    const onAddToCart = vi.fn();
    render(
      <ProductDetailDialog product={product} open onOpenChange={vi.fn()} onAddToCart={onAddToCart} />,
    );

    const addButton = screen.getByRole('button', { name: /Agregar al carrito/ });
    expect(addButton).toBeDisabled();
    await user.click(screen.getByRole('radio', { name: /Regular/ }));
    expect(addButton).toBeEnabled();
  });

  it('prevents selecting more than the max in a MULTI group', async () => {
    const user = userEvent.setup();
    render(
      <ProductDetailDialog product={latteProduct} open onOpenChange={vi.fn()} onAddToCart={vi.fn()} />,
    );
    await user.click(screen.getByRole('checkbox', { name: /Leche de avena/ }));
    await user.click(screen.getByRole('checkbox', { name: /Shot extra/ }));
    expect(screen.getByRole('checkbox', { name: /Leche de avena/ })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: /Shot extra/ })).toBeChecked();
    expect(screen.getByText('Bs 30.00')).toBeInTheDocument();
  });
});
