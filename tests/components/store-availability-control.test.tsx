import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  createDefaultWeeklyBusinessHours,
  type WeeklyBusinessHours,
} from '@/lib/domain/hours';
import type { StoreSettingsAdmin } from '@/modules/admin-settings/admin-settings.types';
import { BusinessHoursEditor } from '@/modules/admin-settings/components/BusinessHoursEditor';
import { StoreAvailabilityControl } from '@/modules/admin-settings/components/StoreAvailabilityControl';

function adminSettings(overrides: Partial<StoreSettingsAdmin> = {}): StoreSettingsAdmin {
  return {
    storeName: 'Nuna Coffee',
    address: 'Renato Prada 20, entre Eduardo Pérez y G. Pacheco',
    whatsappNumber: '+59171234567',
    acceptingOrders: true,
    storeStatus: 'AUTO',
    businessHours: createDefaultWeeklyBusinessHours(),
    hoursSummary: '09:00–12:00 y 16:00–21:00',
    testModeForceOpen: false,
    deliveryEnabled: false,
    deliveryEnabledAt: null,
    deliveryWarnings: [],
    isOpenNow: false,
    scheduleOpenNow: false,
    orderingAvailable: false,
    paymentQrImageUrl: null,
    paymentQrUpdatedAt: null,
    creatorName: 'Equipo Nuna Coffee',
    creatorBio: 'Café de especialidad en Potosí.',
    updatedAt: '2026-12-22T13:00:00.000Z',
    updatedByAuthUserId: null,
    ...overrides,
  };
}

describe('StoreAvailabilityControl', () => {
  it('shows Cerrada and opens manually when toggled while outside schedule', async () => {
    const user = userEvent.setup();
    const onUpdate = vi.fn();
    render(
      <StoreAvailabilityControl
        settings={adminSettings()}
        pending={false}
        error={null}
        success={null}
        onUpdate={onUpdate}
      />,
    );
    const toggle = screen.getByRole('switch', { name: 'Estado de la tienda: Cerrada' });
    expect(toggle).toHaveAttribute('aria-checked', 'false');
    expect(screen.getByText('Cerrada ahora')).toBeInTheDocument();
    expect(screen.getByText(/Según horario \(fuera de horario\)/)).toBeInTheDocument();

    await user.click(toggle);
    expect(onUpdate).toHaveBeenCalledWith(
      { storeStatus: 'OPEN' },
      expect.stringContaining('Tienda abierta manualmente'),
    );
  });

  it('shows manual Abierta/Cerrada state and allows returning to automatic schedule', async () => {
    const user = userEvent.setup();
    const onUpdate = vi.fn();
    render(
      <StoreAvailabilityControl
        settings={adminSettings({
          storeStatus: 'OPEN',
          isOpenNow: true,
          orderingAvailable: true,
          scheduleOpenNow: false,
        })}
        pending={false}
        error={null}
        success={null}
        onUpdate={onUpdate}
      />,
    );
    const toggle = screen.getByRole('switch', { name: 'Estado de la tienda: Abierta' });
    expect(toggle).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByText('Apertura manual activa')).toBeInTheDocument();
    expect(screen.getByText('Abierta ahora')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Volver a horario automático/ }));
    expect(onUpdate).toHaveBeenCalledWith(
      { storeStatus: 'AUTO' },
      expect.stringContaining('horario'),
    );

    await user.click(toggle);
    expect(onUpdate).toHaveBeenCalledWith(
      { storeStatus: 'CLOSED' },
      expect.stringContaining('Tienda cerrada manualmente'),
    );
  });

  it('toggles the explicit temporary test override with a clear test-mode label', async () => {
    const user = userEvent.setup();
    const onUpdate = vi.fn();
    render(
      <StoreAvailabilityControl
        settings={adminSettings()}
        pending={false}
        error={null}
        success={null}
        onUpdate={onUpdate}
      />,
    );
    expect(screen.getByText(/Forzar apertura para pruebas \(temporal\)/)).toBeInTheDocument();
    expect(screen.getByText(/Ignorar horario en checkout/)).toBeInTheDocument();
    expect(screen.getByText(/modo prueba\/demo/i)).toBeInTheDocument();
    const testSwitch = screen.getByRole('switch', {
      name: /Forzar apertura para pruebas \(temporal\)/,
    });
    expect(testSwitch).not.toBeChecked();
    await user.click(testSwitch);
    expect(onUpdate).toHaveBeenCalledWith(
      { testModeForceOpen: true },
      expect.stringContaining('Modo prueba activado'),
    );
  });

  it('shows the active test-mode badge and API errors', () => {
    render(
      <StoreAvailabilityControl
        settings={adminSettings({
          testModeForceOpen: true,
          isOpenNow: true,
          orderingAvailable: true,
        })}
        pending={false}
        error="No se pudo guardar."
        success={null}
        onUpdate={vi.fn()}
      />,
    );
    expect(screen.getByText('Modo prueba/demo activo')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('No se pudo guardar.');
  });
});

describe('BusinessHoursEditor', () => {
  it('saves the 7-day default schedule and marks closed days with no intervals', async () => {
    const onSave = vi.fn();
    const { rerender } = render(
      <BusinessHoursEditor
        businessHours={createDefaultWeeklyBusinessHours()}
        pending={false}
        error={null}
        success={null}
        onSave={onSave}
      />,
    );
    expect(screen.getByText(/America\/La_Paz · Potosí, Bolivia/)).toBeInTheDocument();
    expect(screen.getByLabelText('Lunes apertura turno 1')).toHaveValue('09:00');
    expect(screen.getByLabelText('Sábado cierre turno 2')).toHaveValue('21:00');

    fireEvent.click(screen.getByLabelText('Lunes cerrado'));
    expect(screen.getByText('Cerrado todo el día')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Guardar horario' }));

    expect(onSave).toHaveBeenCalledTimes(1);
    const saved = onSave.mock.calls[0]?.[0] as WeeklyBusinessHours;
    expect(saved).toHaveLength(7);
    expect(saved[0]).toEqual({ day: 1, closed: true, intervals: [] });
    expect(saved[1]).toEqual({
      day: 2,
      closed: false,
      intervals: [
        { open: '09:00', close: '12:00' },
        { open: '16:00', close: '21:00' },
      ],
    });

    const custom: WeeklyBusinessHours = createDefaultWeeklyBusinessHours().map((day) =>
      day.day === 2
        ? { day: 2, closed: false, intervals: [{ open: '10:00', close: '14:00' }] }
        : day,
    );
    rerender(
      <BusinessHoursEditor
        businessHours={custom}
        pending={false}
        error={null}
        success={null}
        onSave={onSave}
      />,
    );
    expect(screen.getByLabelText('Martes apertura turno 1')).toHaveValue('10:00');
    expect(screen.getByLabelText('Martes cierre turno 1')).toHaveValue('14:00');
    expect(screen.getByLabelText('Martes apertura turno 2')).toHaveValue('');
  });

  it('blocks saving with clear validation when a day is incomplete or overlapping', () => {
    const onSave = vi.fn();
    render(
      <BusinessHoursEditor
        businessHours={createDefaultWeeklyBusinessHours()}
        pending={false}
        error={null}
        success={null}
        onSave={onSave}
      />,
    );
    fireEvent.change(screen.getByLabelText('Martes cierre turno 1'), {
      target: { value: '' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar horario' }));
    expect(
      screen.getByText('Completa la apertura y el cierre de Martes o marca el día como cerrado.'),
    ).toBeInTheDocument();
    expect(onSave).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText('Martes cierre turno 1'), {
      target: { value: '08:00' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar horario' }));
    expect(
      screen.getByText('En Martes, la hora de cierre debe ser mayor que la hora de apertura.'),
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Martes cierre turno 1'), {
      target: { value: '12:00' },
    });
    fireEvent.change(screen.getByLabelText('Martes apertura turno 2'), {
      target: { value: '11:00' },
    });
    fireEvent.change(screen.getByLabelText('Martes cierre turno 2'), {
      target: { value: '15:00' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar horario' }));
    expect(
      screen.getByText('En Martes, el segundo turno no puede superponerse con el primero.'),
    ).toBeInTheDocument();
    expect(onSave).not.toHaveBeenCalled();
  });

  it('restores the habitual schedule locally and allows clearing the second shift', () => {
    const onSave = vi.fn();
    render(
      <BusinessHoursEditor
        businessHours={createDefaultWeeklyBusinessHours().map((day) =>
          day.day === 1
            ? { day: 1, closed: false, intervals: [{ open: '10:00', close: '18:00' }] }
            : day,
        )}
        pending={false}
        error={null}
        success={null}
        onSave={onSave}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: /Restaurar habitual/ }));
    expect(screen.getByLabelText('Lunes apertura turno 1')).toHaveValue('09:00');
    expect(screen.getByLabelText('Lunes cierre turno 2')).toHaveValue('21:00');
  });
});
