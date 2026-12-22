import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Field } from '@/components/ui/Field';
import { Money } from '@/components/ui/Money';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';

describe('shared UI primitives', () => {
  it('renders accessible button, badge, and field error wiring', () => {
    render(
      <div>
        <Button disabled>Enviar</Button>
        <Badge tone="success">Abierto</Badge>
        <Field label="Teléfono" htmlFor="phone" error="Número inválido" required>
          <input id="phone" />
        </Field>
      </div>,
    );
    expect(screen.getByRole('button', { name: 'Enviar' })).toBeDisabled();
    expect(screen.getByText('Abierto')).toBeInTheDocument();
    expect(screen.getByLabelText(/Teléfono/)).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Número inválido');
  });

  it('renders es-BO status labels and BOB money formatting', () => {
    render(
      <div>
        <StatusBadge kind="order" value="RECEIVED" />
        <StatusBadge kind="payment" value="PAYMENT_SUBMITTED" />
        <Money cents={2500} />
      </div>,
    );
    expect(screen.getByText('Recibido')).toBeInTheDocument();
    expect(screen.getByText('Comprobante enviado')).toBeInTheDocument();
    expect(screen.getByText('Bs 25.00')).toBeInTheDocument();
  });

  it('renders empty and error states with retry action', () => {
    render(
      <div>
        <EmptyState title="Tu carrito está vacío." />
        <ErrorState message="Error de red" onRetry={() => undefined} />
      </div>,
    );
    expect(screen.getByText('Tu carrito está vacío.')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Error de red');
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
  });
});
