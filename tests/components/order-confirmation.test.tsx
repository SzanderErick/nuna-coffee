import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { OrderConfirmation } from '@/modules/ordering/components/OrderConfirmation';
import { sampleOrder } from '../helpers/fixtures';

describe('OrderConfirmation', () => {
  it('shows order number, totals, fulfillment, payment status, tracking link, and WhatsApp button', () => {
    render(<OrderConfirmation order={sampleOrder} />);

    expect(screen.getByRole('heading', { name: '¡Pedido confirmado!' })).toBeInTheDocument();
    expect(screen.getByText('N-20261222-001')).toBeInTheDocument();
    expect(screen.getAllByText('Bs 29.00').length).toBeGreaterThan(0);
    expect(screen.getByText('Recibido')).toBeInTheDocument();
    expect(screen.getByText('Comprobante enviado')).toBeInTheDocument();
    expect(screen.getByText('Pago por QR')).toBeInTheDocument();
    expect(screen.getByText(/Hora de recojo: 10:30/)).toBeInTheDocument();
    expect(screen.getByText(/1 × Latte/)).toBeInTheDocument();
    expect(screen.getByText(/Grande · Leche de avena/)).toBeInTheDocument();
    expect(screen.getByText(/Sin azúcar/)).toBeInTheDocument();

    const whatsapp = screen.getByRole('link', { name: /Enviar comprobante por WhatsApp/ });
    expect(whatsapp).toHaveAttribute('href', sampleOrder.whatsappUrl);
    const tracking = screen.getByRole('link', { name: /Ver seguimiento/ });
    expect(tracking).toHaveAttribute('href', sampleOrder.trackingUrl);
  });

  it('uses the cash WhatsApp label for cash orders', () => {
    render(
      <OrderConfirmation
        order={{ ...sampleOrder, paymentMethod: 'CASH_ON_PICKUP', paymentStatus: 'UNPAID' }}
      />,
    );
    expect(screen.getByRole('link', { name: /Escribir por WhatsApp/ })).toBeInTheDocument();
    expect(screen.getByText('Pendiente de pago')).toBeInTheDocument();
  });
});
