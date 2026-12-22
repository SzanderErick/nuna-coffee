import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MyOrdersPage } from '@/modules/orders-history/components/MyOrdersPage';
import {
  saveOrderToHistory,
  SAVED_ORDERS_STORAGE_KEY,
} from '@/modules/orders-history/savedOrders';

const token = 'abcdefghijklmnopqrstuvwxyzABCDEF';

describe('MyOrdersPage', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('shows an empty state when there are no saved orders', async () => {
    render(<MyOrdersPage />);
    expect(await screen.findByText('Aún no tienes pedidos guardados')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver menú' })).toHaveAttribute('href', '/');
  });

  it('lists saved orders with tracking link, search, and direct token access', async () => {
    saveOrderToHistory({
      orderNumber: 'N-20261222-001',
      trackingToken: token,
      createdAt: '2026-12-22T14:30:00.000Z',
      totalCents: 2900,
      customerName: 'Ana Quispe',
      fulfillmentType: 'PICKUP',
    });
    saveOrderToHistory({
      orderNumber: 'N-20261222-002',
      trackingToken: 'b'.repeat(32),
      createdAt: '2026-12-22T15:00:00.000Z',
      totalCents: 4500,
      customerName: 'Luis Pérez',
      fulfillmentType: 'DELIVERY',
    });

    const user = userEvent.setup();
    render(<MyOrdersPage />);

    expect(await screen.findByText('N-20261222-001')).toBeInTheDocument();
    expect(screen.getByText('N-20261222-002')).toBeInTheDocument();
    expect(screen.getByText('Cliente: Ana Quispe')).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'Ver seguimiento' })[1]).toHaveAttribute(
      'href',
      `/order/${token}`,
    );

    const search = screen.getByLabelText('Buscar pedido');
    await user.type(search, '002');
    expect(screen.getByText('N-20261222-002')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText('N-20261222-001')).not.toBeInTheDocument());

    await user.clear(search);
    await user.type(search, 'zzz');
    expect(screen.getByText('No encontramos ese pedido')).toBeInTheDocument();

    await user.clear(search);
    await user.type(search, token);
    expect(screen.getByText('N-20261222-001')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Abrir seguimiento con este código' })).toHaveAttribute(
      'href',
      `/order/${token}`,
    );
  });

  it('ignores malformed stored data safely', async () => {
    window.localStorage.setItem(SAVED_ORDERS_STORAGE_KEY, 'not-json');
    render(<MyOrdersPage />);
    expect(await screen.findByText('Aún no tienes pedidos guardados')).toBeInTheDocument();
  });
});
