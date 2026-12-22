import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DEFAULT_WEEKLY_BUSINESS_HOURS } from '@/lib/domain/hours';
import { sampleStore } from '../helpers/fixtures';

vi.mock('@/modules/admin-settings/admin-settings.hooks', () => ({
  useAdminSettings: vi.fn(),
}));

import { useAdminSettings } from '@/modules/admin-settings/admin-settings.hooks';
import { DeliveryReminderBanner } from '@/modules/admin-shell/components/DeliveryReminderBanner';
import { DeliveryToggle } from '@/modules/admin-settings/components/DeliveryToggle';
import type { StoreSettingsAdmin } from '@/modules/admin-settings/admin-settings.types';

const mockUseAdminSettings = vi.mocked(useAdminSettings);

function settings(overrides: Partial<StoreSettingsAdmin> = {}): StoreSettingsAdmin {
  return {
    storeName: sampleStore.storeName,
    address: sampleStore.address,
    whatsappNumber: sampleStore.whatsappNumber,
    acceptingOrders: true,
    storeStatus: 'AUTO',
    businessHours: DEFAULT_WEEKLY_BUSINESS_HOURS,
    hoursSummary: '09:00–12:00 y 16:00–21:00',
    testModeForceOpen: false,
    deliveryEnabled: true,
    deliveryEnabledAt: '2026-12-22T09:00:00.000Z',
    deliveryWarnings: [],
    isOpenNow: true,
    scheduleOpenNow: true,
    orderingAvailable: true,
    paymentQrImageUrl: sampleStore.paymentQrImageUrl,
    paymentQrUpdatedAt: sampleStore.paymentQrUpdatedAt,
    creatorName: sampleStore.creator.name,
    creatorBio: sampleStore.creator.bio,
    updatedAt: '2026-12-22T13:00:00.000Z',
    updatedByAuthUserId: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
    ...overrides,
  };
}

describe('admin delivery reminder banner', () => {
  beforeEach(() => {
    mockUseAdminSettings.mockReset();
  });

  it('renders both reminder messages with a link to settings when warnings exist', () => {
    mockUseAdminSettings.mockReturnValue({
      data: settings({
        deliveryEnabled: true,
        deliveryWarnings: ['OUTSIDE_BUSINESS_HOURS', 'ENABLED_OVER_4_HOURS'],
      }),
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useAdminSettings>);

    render(<DeliveryReminderBanner />);
    expect(screen.getByRole('alert')).toHaveTextContent('Recordatorio de delivery');
    expect(screen.getByText(/fuera del horario de atención/)).toBeInTheDocument();
    expect(screen.getByText(/más de 4 horas activado/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Revisar configuración' })).toHaveAttribute(
      'href',
      '/admin/settings',
    );
  });

  it('hides the banner when delivery is OFF or there are no warnings', () => {
    mockUseAdminSettings.mockReturnValue({
      data: settings({ deliveryEnabled: false, deliveryWarnings: [] }),
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useAdminSettings>);
    const { container } = render(<DeliveryReminderBanner />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe('DeliveryToggle', () => {
  it('shows current state and calls onChange with the next value', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const { rerender } = render(
      <DeliveryToggle
        deliveryEnabled={false}
        deliveryEnabledAt={null}
        warnings={[]}
        pending={false}
        onChange={onChange}
      />,
    );
    const toggle = screen.getByRole('switch');
    expect(toggle).toHaveAttribute('aria-checked', 'false');
    await user.click(toggle);
    expect(onChange).toHaveBeenCalledWith(true);

    rerender(
      <DeliveryToggle
        deliveryEnabled
        deliveryEnabledAt="2026-12-22T09:00:00.000Z"
        warnings={['OUTSIDE_BUSINESS_HOURS']}
        pending={false}
        onChange={onChange}
      />,
    );
    expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByText(/Fuera del horario de atención/)).toBeInTheDocument();
    expect(screen.getByText(/Activado desde:/)).toBeInTheDocument();
  });
});
