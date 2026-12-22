import { describe, expect, it } from 'vitest';
import {
  computeDeliveryEnabledAtUpdate,
  computeDeliveryWarnings,
} from '@/lib/domain/delivery-warnings';

function boliviaDate(isoLocal: string): Date {
  const [datePart, timePart] = isoLocal.split('T');
  const [hour, minute] = (timePart ?? '00:00').split(':').map(Number);
  const utcHour = (hour ?? 0) + 4;
  const date = new Date(`${datePart}T00:00:00.000Z`);
  date.setUTCHours(utcHour, minute ?? 0, 0, 0);
  return date;
}

describe('delivery toggle warnings', () => {
  it('returns no warnings when delivery is OFF', () => {
    expect(
      computeDeliveryWarnings(
        { deliveryEnabled: false, deliveryEnabledAt: '2026-12-22T10:00:00.000Z' },
        boliviaDate('2026-12-22T13:00'),
      ),
    ).toEqual([]);
  });

  it('warns OUTSIDE_BUSINESS_HOURS when delivery is ON and store is closed', () => {
    const now = boliviaDate('2026-12-22T13:00');
    expect(
      computeDeliveryWarnings(
        { deliveryEnabled: true, deliveryEnabledAt: now.toISOString() },
        now,
      ),
    ).toEqual(['OUTSIDE_BUSINESS_HOURS']);
  });

  it('warns ENABLED_OVER_4_HOURS only when strictly over 4 hours', () => {
    const enabledAt = boliviaDate('2026-12-22T09:00');
    const exactlyFourHours = boliviaDate('2026-12-22T13:00'); // closed -> outside warning
    const atFourHoursOpen = boliviaDate('2026-12-22T09:00');
    void exactlyFourHours;
    void atFourHoursOpen;

    // Open at 16:00, enabled since 10:00 (6h) -> ENABLED_OVER_4_HOURS only (open at 16:00)
    expect(
      computeDeliveryWarnings(
        { deliveryEnabled: true, deliveryEnabledAt: enabledAt.toISOString() },
        boliviaDate('2026-12-22T16:00'),
      ),
    ).toEqual(['ENABLED_OVER_4_HOURS']);

    // Boundary: exactly 4h later while open? 09:00 + 4h = 13:00 (closed), so use 12:00 open? closed.
    // Use an open enabled time 11:00 + 4h = 15:00 (closed); test strict comparison directly at 15:00
    // and just over 4h -> still closed (both would include outside). Use 16:00 enabled -> 20:00 is
    // exactly 4h and open, no warning.
    const enabledAt16 = boliviaDate('2026-12-22T16:00');
    expect(
      computeDeliveryWarnings(
        { deliveryEnabled: true, deliveryEnabledAt: enabledAt16.toISOString() },
        boliviaDate('2026-12-22T20:00'),
      ),
    ).toEqual([]);
    expect(
      computeDeliveryWarnings(
        { deliveryEnabled: true, deliveryEnabledAt: enabledAt16.toISOString() },
        boliviaDate('2026-12-22T20:01'),
      ),
    ).toEqual(['ENABLED_OVER_4_HOURS']);
  });

  it('returns both warnings when outside hours and over 4 hours', () => {
    const now = boliviaDate('2026-12-22T21:30');
    const enabledAt = boliviaDate('2026-12-22T09:00');
    expect(
      computeDeliveryWarnings(
        { deliveryEnabled: true, deliveryEnabledAt: enabledAt.toISOString() },
        now,
      ),
    ).toEqual(['OUTSIDE_BUSINESS_HOURS', 'ENABLED_OVER_4_HOURS']);
  });

  it('sets deliveryEnabledAt only on OFF->ON, keeps it on idempotent ON, clears on OFF', () => {
    const now = new Date('2026-12-22T14:00:00.000Z');
    const previous = '2026-12-22T10:00:00.000Z';
    expect(computeDeliveryEnabledAtUpdate(false, null, true, now)).toBe(now.toISOString());
    expect(computeDeliveryEnabledAtUpdate(true, previous, true, now)).toBe(previous);
    expect(computeDeliveryEnabledAtUpdate(true, previous, false, now)).toBeNull();
    expect(computeDeliveryEnabledAtUpdate(false, null, false, now)).toBeNull();
  });
});
