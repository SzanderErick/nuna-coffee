import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { AdminOrderSummary } from '@/modules/admin-orders/admin-orders.types';
import { OrderCard } from '@/modules/admin-orders/components/OrderCard';
import { DeleteOrderHistoryDialog } from '@/modules/admin-orders/components/DeleteOrderHistoryDialog';

const iso = '2026-12-22T14:30:00.000Z';
const baseOrder: AdminOrderSummary = {
  id: '88888888-8888-4888-8888-888888888888',
  orderNumber: 'N-20261222-001',
  status: 'COMPLETED',
  paymentMethod: 'QR',
  paymentStatus: 'PAID',
  fulfillmentType: 'PICKUP',
  pickupTime: '10:30',
  deliveryReference: null,
  notes: null,
  customerName: 'Ana Quispe',
  customerPhone: '+59171234567',
  currency: 'BOB',
  subtotalCents: 2900,
  totalCents: 2900,
  hasPaymentProof: true,
  createdAt: iso,
  updatedAt: iso,
  statusUpdatedAt: iso,
  items: [
    {
      id: '99999999-9999-4999-8999-999999999999',
      productId: '11111111-1111-4111-8111-111111111111',
      productName: 'Latte',
      unitPriceCents: 2900,
      quantity: 1,
      lineTotalCents: 2900,
      notes: null,
      options: [],
    },
  ],
};

const noopHandlers = {
  onAdvance: vi.fn(),
  onCancelRequest: vi.fn(),
  onTogglePayment: vi.fn(),
};

describe('order history deletion UI', () => {
  it('does not show delete for active orders and keeps cancel-with-reason available', () => {
    render(
      <OrderCard
        order={{ ...baseOrder, status: 'PREPARING', paymentStatus: 'PAID' }}
        isPending={false}
        onDeleteHistory={vi.fn()}
        {...noopHandlers}
      />,
    );
    expect(screen.queryByRole('button', { name: /Eliminar del historial/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cancelar pedido' })).toBeInTheDocument();
  });

  it('shows Eliminar del historial only for COMPLETED + PAID history orders', async () => {
    const user = userEvent.setup();
    const onDeleteHistory = vi.fn();
    const { rerender } = render(
      <OrderCard
        order={baseOrder}
        isPending={false}
        onDeleteHistory={onDeleteHistory}
        {...noopHandlers}
      />,
    );
    const deleteButton = screen.getByRole('button', { name: /Eliminar del historial/i });
    expect(deleteButton).toHaveClass('text-red-700');
    await user.click(deleteButton);
    expect(onDeleteHistory).toHaveBeenCalledWith(baseOrder);

    rerender(
      <OrderCard
        order={{ ...baseOrder, paymentStatus: 'UNPAID' }}
        isPending={false}
        onDeleteHistory={onDeleteHistory}
        {...noopHandlers}
      />,
    );
    expect(screen.queryByRole('button', { name: /Eliminar del historial/i })).not.toBeInTheDocument();

    rerender(
      <OrderCard
        order={{ ...baseOrder, status: 'CANCELLED', paymentStatus: 'UNPAID' }}
        isPending={false}
        onDeleteHistory={onDeleteHistory}
        {...noopHandlers}
      />,
    );
    expect(screen.getByRole('button', { name: /Eliminar del historial/i })).toBeInTheDocument();
  });

  it('shows a red confirmation dialog for single order deletion', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    const onClose = vi.fn();
    render(
      <DeleteOrderHistoryDialog
        open
        mode="single"
        orderNumber="N-20261222-001"
        pending={false}
        error={null}
        onClose={onClose}
        onConfirm={onConfirm}
      />,
    );
    const dialog = screen.getByRole('dialog');
    expect(
      within(dialog).getByRole('heading', {
        name: '¿Estás seguro de eliminar este pedido del historial?',
      }),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText(
        'Se borrarán el pedido y su comprobante de pago para liberar espacio. Esta acción no se puede deshacer.',
      ),
    ).toBeInTheDocument();
    expect(within(dialog).getByText('Pedido: N-20261222-001')).toBeInTheDocument();
    const confirm = within(dialog).getByRole('button', { name: 'Sí, eliminar definitivamente' });
    expect(confirm).toHaveClass('bg-[var(--nuna-danger)]');
    await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }));
    expect(onClose).toHaveBeenCalledTimes(1);
    await user.click(confirm);
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('shows the bulk cleanup confirmation dialog and backend error', () => {
    render(
      <DeleteOrderHistoryDialog
        open
        mode="all"
        orderNumber={null}
        pending={false}
        error="Solo se pueden eliminar pedidos del historial que estén completados y pagados o cancelados."
        onClose={vi.fn()}
        onConfirm={vi.fn()}
      />,
    );
    const dialog = screen.getByRole('dialog');
    expect(
      within(dialog).getByRole('heading', {
        name: '¿Estás seguro de eliminar todo el historial completado?',
      }),
    ).toBeInTheDocument();
    expect(within(dialog).getByRole('alert')).toHaveTextContent(
      'Solo se pueden eliminar pedidos del historial que estén completados y pagados o cancelados.',
    );
  });
});
