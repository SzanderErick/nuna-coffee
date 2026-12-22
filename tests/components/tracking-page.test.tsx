import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ApiError } from '@/lib/api/client';
import type { OrderPublic } from '@/modules/ordering/ordering.types';

vi.mock('@/modules/tracking/tracking.hooks', () => ({
  useOrderTracking: vi.fn(),
}));

import { useOrderTracking } from '@/modules/tracking/tracking.hooks';
import { TrackingPage } from '@/modules/tracking/components/TrackingPage';

const mockUseOrderTracking = vi.mocked(useOrderTracking);

const trackingOrder: OrderPublic = {
  id: '88888888-8888-4888-8888-888888888888',
  orderNumber: 'N-20261222-001',
  customerName: 'Ana Quispe',
  storeWhatsappNumber: '+59171234567',
  status: 'PREPARING',
  paymentMethod: 'QR',
  paymentStatus: 'PAYMENT_SUBMITTED',
  fulfillmentType: 'PICKUP',
  pickupTime: '10:30',
  deliveryReference: null,
  notes: 'Sin azúcar',
  currency: 'BOB',
  subtotalCents: 2900,
  totalCents: 2900,
  createdAt: '2026-12-22T14:30:00.000Z',
  updatedAt: '2026-12-22T14:35:00.000Z',
  statusUpdatedAt: '2026-12-22T14:35:00.000Z',
  items: [
    {
      id: '99999999-9999-4999-8999-999999999999',
      productId: '11111111-1111-4111-8111-111111111111',
      productName: 'Latte',
      unitPriceCents: 2900,
      quantity: 1,
      lineTotalCents: 2900,
      notes: null,
      options: [{ id: 'a1', optionId: 'opt-grande', optionName: 'Grande', priceDeltaCents: 500 }],
    },
  ],
  statusEvents: [
    {
      id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
      fromStatus: null,
      toStatus: 'RECEIVED',
      reason: null,
      createdAt: '2026-12-22T14:30:00.000Z',
    },
    {
      id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
      fromStatus: 'RECEIVED',
      toStatus: 'PREPARING',
      reason: null,
      createdAt: '2026-12-22T14:35:00.000Z',
    },
  ],
};

function setHookValue(overrides: Record<string, unknown>) {
  mockUseOrderTracking.mockReturnValue({
    data: undefined,
    error: null,
    isLoading: false,
    isFetching: false,
    isError: false,
    refetch: vi.fn(),
    ...overrides,
  } as unknown as ReturnType<typeof useOrderTracking>);
}

describe('TrackingPage', () => {
  beforeEach(() => {
    mockUseOrderTracking.mockReset();
  });

  it('renders status, payment labels, timeline, fulfillment and order summary', () => {
    setHookValue({ data: trackingOrder });
    render(<TrackingPage trackingToken="abcdefghijklmnopqrstuvwxyzABCDEF" />);

    expect(screen.getByRole('heading', { name: 'Seguimiento de pedido' })).toBeInTheDocument();
    expect(screen.getAllByText('N-20261222-001').length).toBeGreaterThan(0);
    expect(screen.getAllByText('En preparación').length).toBeGreaterThan(0);
    expect(screen.getByText('Comprobante enviado')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Historial del pedido' })).toBeInTheDocument();
    expect(screen.getByText('Recibido')).toBeInTheDocument();
    expect(screen.getByText(/Hora de recojo: 10:30/)).toBeInTheDocument();
    expect(screen.getByText(/1 × Latte/)).toBeInTheDocument();
    expect(screen.getAllByText('Bs 29.00').length).toBeGreaterThan(0);
    expect(screen.getByText('Se actualiza automáticamente cada 5 segundos.')).toBeInTheDocument();

    const whatsapp = screen.getByRole('link', { name: 'Contactar por WhatsApp' });
    expect(whatsapp).toHaveAttribute('target', '_blank');
    const href = whatsapp.getAttribute('href') ?? '';
    expect(href.startsWith('https://wa.me/59171234567?text=')).toBe(true);
    const decoded = decodeURIComponent(href.split('?text=')[1] ?? '');
    expect(decoded).toContain('Hola Nuna Coffee, soy Ana Quispe.');
    expect(decoded).toContain('Acabo de realizar el pedido N-20261222-001 por Bs 29.00.');
    expect(decoded).toContain('Pasaré a recogerlo al local (hora por confirmar por el local).');
    expect(decoded).toContain('Pago: Pago por QR (Comprobante enviado).');
    expect(decoded).toContain('Seguimiento:');
    expect(decoded).toContain('/order/abcdefghijklmnopqrstuvwxyzABCDEF');
    expect(
      screen.getByText(
        'Usa este botón solo si tienes alguna consulta o inconveniente; todo el estado de tu pedido se actualiza aquí en vivo.',
      ),
    ).toBeInTheDocument();
  });

  it('shows the generic not-found state for 404 errors without leaking data', () => {
    setHookValue({
      error: new ApiError('ORDER_NOT_FOUND', 'Pedido no encontrado.', 404),
      isError: true,
    });
    render(<TrackingPage trackingToken="invalid" />);
    expect(screen.getByText('Pedido no encontrado')).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'Volver al menú' })[0]).toHaveAttribute('href', '/');
    expect(screen.queryByText('N-20261222-001')).not.toBeInTheDocument();
  });

  it('keeps last known order visible with a retry notice when a refresh fails', () => {
    setHookValue({
      data: { ...trackingOrder, status: 'COMPLETED', updatedAt: '2026-12-22T14:40:00.000Z' },
      error: new ApiError('NETWORK_ERROR', 'Sin conexión', 0),
      isError: true,
    });
    render(<TrackingPage trackingToken="abcdefghijklmnopqrstuvwxyzABCDEF" />);
    expect(
      screen.getByText('No pudimos actualizar el estado. Mostrando la última información disponible.'),
    ).toBeInTheDocument();
    expect(screen.getAllByText('N-20261222-001').length).toBeGreaterThan(0);
    expect(screen.getByText('Completado')).toBeInTheDocument();
    expect(screen.getByText('Seguimiento finalizado')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Contactar por WhatsApp' })).toBeInTheDocument();
  });

  it('shows loading skeleton initially', () => {
    setHookValue({ isLoading: true });
    render(<TrackingPage trackingToken="abcdefghijklmnopqrstuvwxyzABCDEF" />);
    expect(screen.getByLabelText('Cargando seguimiento')).toBeInTheDocument();
  });
});
