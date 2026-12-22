import { describe, expect, it } from 'vitest';
import { ADDRESS, BUSINESS_HOURS, isOpenNow, isOrderingAvailable } from '@/lib/domain/hours';
import { getBusinessDateIso, getBusinessDateKey } from '@/lib/domain/time';

function boliviaDate(isoLocal: string): Date {
  // America/La_Paz is UTC-4, so local time + 4 hours = UTC.
  const [datePart, timePart] = isoLocal.split('T');
  const [hour, minute] = (timePart ?? '00:00').split(':').map(Number);
  const utcHour = (hour ?? 0) + 4;
  const date = new Date(`${datePart}T00:00:00.000Z`);
  date.setUTCHours(utcHour, minute ?? 0, 0, 0);
  return date;
}

describe('store hours and address', () => {
  it('uses the Potosi address and fixed opening hours', () => {
    expect(ADDRESS).toBe('Renato Prada 20, entre Eduardo Pérez y G. Pacheco');
    expect(BUSINESS_HOURS).toEqual({
      morning: { open: '09:00', close: '12:00' },
      afternoon: { open: '16:00', close: '21:00' },
      timezone: 'America/La_Paz',
      utcOffset: '-04:00',
    });
  });

  it.each([
    ['08:59', false],
    ['09:00', true],
    ['11:59', true],
    ['12:00', false],
    ['15:59', false],
    ['16:00', true],
    ['20:59', true],
    ['21:00', false],
    ['22:00', false],
  ])('isOpenNow at %s is %s in America/La_Paz', (time, expected) => {
    expect(isOpenNow(boliviaDate(`2026-12-22T${time}`))).toBe(expected);
  });

  it('requires acceptingOrders AND open hours', () => {
    const openMoment = boliviaDate('2026-12-22T10:30');
    const closedMoment = boliviaDate('2026-12-22T13:00');
    expect(isOrderingAvailable({ acceptingOrders: true }, openMoment)).toBe(true);
    expect(isOrderingAvailable({ acceptingOrders: false }, openMoment)).toBe(false);
    expect(isOrderingAvailable({ acceptingOrders: true }, closedMoment)).toBe(false);
  });

  it('computes business date in America/La_Paz around UTC midnight', () => {
    // 2026-12-23 01:30 UTC == 2026-12-22 21:30 in La Paz
    const instant = new Date('2026-12-23T01:30:00.000Z');
    expect(getBusinessDateKey(instant)).toBe('20261222');
    expect(getBusinessDateIso(instant)).toBe('2026-12-22');
  });
});
