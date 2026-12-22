import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  needsPickupTimeConfirmation,
  PickupTimeControl,
} from '@/modules/admin-orders/components/PickupTimeControl';

describe('PickupTimeControl', () => {
  it('detects PENDING pickup orders that need confirmation', () => {
    expect(needsPickupTimeConfirmation('PICKUP', 'Por confirmar')).toBe(true);
    expect(needsPickupTimeConfirmation('PICKUP', '')).toBe(true);
    expect(needsPickupTimeConfirmation('PICKUP', null)).toBe(true);
    expect(needsPickupTimeConfirmation('PICKUP', '18:30')).toBe(false);
    expect(needsPickupTimeConfirmation('DELIVERY', 'Por confirmar')).toBe(false);
  });

  it('shows the prominent red alert for pending pickup time and lets admin confirm it', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValue(null);
    render(
      <PickupTimeControl
        fulfillmentType="PICKUP"
        pickupTime="Por confirmar"
        onSave={onSave}
      />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Confirma la hora de recojo');
    const input = screen.getByLabelText('Hora estimada de recojo');
    const button = screen.getByRole('button', { name: 'Confirmar hora' });

    await user.click(button);
    expect(screen.getByText('Ingresa una hora estimada de recojo (1 a 40 caracteres).')).toBeInTheDocument();
    expect(onSave).not.toHaveBeenCalled();

    await user.type(input, '18:30');
    await user.click(button);
    expect(onSave).toHaveBeenCalledWith('18:30');
  });

  it('shows confirmed pickup time with an edit action and validates errors returned by the API', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValue('No se pudo guardar la hora.');
    render(
      <PickupTimeControl fulfillmentType="PICKUP" pickupTime="10:30" onSave={onSave} />,
    );
    expect(screen.getByText(/Hora de recojo:/).parentElement).toHaveTextContent('10:30');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Editar hora' }));
    const input = screen.getByLabelText('Hora estimada de recojo');
    await user.clear(input);
    await user.type(input, '11:00');
    await user.click(screen.getByRole('button', { name: 'Guardar hora' }));
    expect(onSave).toHaveBeenCalledWith('11:00');
    expect(await screen.findByText('No se pudo guardar la hora.')).toBeInTheDocument();
  });

  it('renders nothing for DELIVERY orders', () => {
    const { container } = render(
      <PickupTimeControl fulfillmentType="DELIVERY" pickupTime={null} onSave={vi.fn()} />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});
