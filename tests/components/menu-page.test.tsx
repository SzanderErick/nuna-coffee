import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { sampleMenu } from '../helpers/fixtures';

vi.mock('@/modules/catalog/catalog.hooks', () => ({
  useMenu: () => ({
    data: sampleMenu,
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useStoreStatus: () => ({
    data: sampleMenu.store,
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
}));

import { MenuPage } from '@/modules/catalog/components/MenuPage';
import { useCartStore } from '@/modules/cart/cart.store';

describe('MenuPage', () => {
  beforeEach(() => {
    useCartStore.setState({ lines: [] });
  });

  it('shows store facts, searches accent-insensitively, and marks sold-out items', async () => {
    const user = userEvent.setup();
    render(<MenuPage />);

    expect(screen.getByText(/Renato Prada 20, entre Eduardo Pérez y G\. Pacheco/)).toBeInTheDocument();
    expect(screen.getByText('09:00–12:00 y 16:00–21:00')).toBeInTheDocument();
    expect(screen.getByText('Abierto ahora')).toBeInTheDocument();
    expect(screen.getByText('Solo recojo en tienda')).toBeInTheDocument();
    expect(screen.getByText('Cold Brew')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Agotado' })).toBeDisabled();

    const search = screen.getByLabelText('Buscar productos');
    await user.type(search, 'cafe');
    expect(screen.getByText('Café del Día')).toBeInTheDocument();
    expect(screen.queryByText('Latte')).not.toBeInTheDocument();

    await user.clear(search);
    await user.type(search, 'zzz');
    expect(screen.getByText('No encontramos productos')).toBeInTheDocument();
    await user.click(screen.getAllByRole('button', { name: 'Limpiar búsqueda' })[0]!);
    expect(screen.getByText('Latte')).toBeInTheDocument();
  });

  it('configures and adds a product to the cart', async () => {
    const user = userEvent.setup();
    render(<MenuPage />);

    await user.click(screen.getByRole('button', { name: 'Personalizar' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.click(screen.getByRole('radio', { name: /Grande/ }));
    await user.click(screen.getByRole('button', { name: /Agregar al carrito/ }));

    await waitFor(() => {
      expect(useCartStore.getState().lines).toHaveLength(1);
    });
    expect(useCartStore.getState().lines[0]).toMatchObject({
      productName: 'Latte',
      quantity: 1,
      unitPriceCents: 2500,
    });
    expect(screen.getByLabelText(/Carrito, 1 productos/)).toBeInTheDocument();
  });
});
