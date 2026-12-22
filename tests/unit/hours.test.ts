import { describe, expect, it } from 'vitest';
import {
  ADDRESS,
  BUSINESS_HOURS,
  computeStoreOpenState,
  createDefaultWeeklyBusinessHours,
  formatWeeklyHoursSummary,
  isOpenNow,
  isOrderingAvailable,
  isWithinWeeklySchedule,
  normalizeWeeklyBusinessHours,
  type WeeklyBusinessHours,
} from '@/lib/domain/hours';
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

  it('supports a weekly schedule with closed days and custom hours', () => {
    const schedule: WeeklyBusinessHours = createDefaultWeeklyBusinessHours().map((day) =>
      day.day === 7
        ? { day: 7, closed: true, intervals: [] }
        : day.day === 6
          ? { day: 6, closed: false, intervals: [{ open: '10:00', close: '14:00' }] }
          : day,
    );
    // 2026-12-26 is Saturday; 2026-12-27 is Sunday.
    expect(isWithinWeeklySchedule(boliviaDate('2026-12-26T09:30'), schedule)).toBe(false);
    expect(isWithinWeeklySchedule(boliviaDate('2026-12-26T10:00'), schedule)).toBe(true);
    expect(isWithinWeeklySchedule(boliviaDate('2026-12-26T13:59'), schedule)).toBe(true);
    expect(isWithinWeeklySchedule(boliviaDate('2026-12-26T14:00'), schedule)).toBe(false);
    expect(isWithinWeeklySchedule(boliviaDate('2026-12-27T10:30'), schedule)).toBe(false);
    expect(formatWeeklyHoursSummary(schedule)).toContain('Sáb 10:00–14:00');
    expect(formatWeeklyHoursSummary(schedule)).toContain('Dom cerrado');
  });

  it('normalizes malformed schedule data safely to defaults', () => {
    const normalized = normalizeWeeklyBusinessHours([{ day: 1, closed: true, intervals: [] }]);
    expect(normalized).toHaveLength(7);
    expect(normalized[0]).toEqual({ day: 1, closed: true, intervals: [] });
    expect(normalized[1]?.intervals).toHaveLength(2);
    expect(normalizeWeeklyBusinessHours('bad')[0]?.intervals[0]).toEqual({
      open: '09:00',
      close: '12:00',
    });
  });

  it('manual Abierta override allows ordering while closed by schedule', () => {
    const closedMoment = boliviaDate('2026-12-22T13:00');
    const schedule = createDefaultWeeklyBusinessHours();
    expect(
      computeStoreOpenState(
        { acceptingOrders: true, storeStatus: 'AUTO', businessHours: schedule },
        closedMoment,
      ).orderingAvailable,
    ).toBe(false);
    const forcedOpen = computeStoreOpenState(
      { acceptingOrders: false, storeStatus: 'OPEN', businessHours: schedule },
      closedMoment,
    );
    expect(forcedOpen.scheduleOpen).toBe(false);
    expect(forcedOpen.isOpenNow).toBe(true);
    expect(forcedOpen.orderingAvailable).toBe(true);
  });

  it('manual Cerrada closes ordering even during schedule hours', () => {
    const openMoment = boliviaDate('2026-12-22T10:30');
    const state = computeStoreOpenState(
      {
        acceptingOrders: true,
        storeStatus: 'CLOSED',
        businessHours: createDefaultWeeklyBusinessHours(),
      },
      openMoment,
    );
    expect(state.scheduleOpen).toBe(true);
    expect(state.isOpenNow).toBe(false);
    expect(state.orderingAvailable).toBe(false);
  });

  it('test override forces ordering at any time', () => {
    const closedMoment = boliviaDate('2026-12-22T03:00');
    const schedule: WeeklyBusinessHours = createDefaultWeeklyBusinessHours().map((day) => ({
      ...day,
      closed: true,
      intervals: [],
    }));
    const state = computeStoreOpenState(
      {
        acceptingOrders: false,
        storeStatus: 'CLOSED',
        businessHours: schedule,
        testModeForceOpen: true,
      },
      closedMoment,
    );
    expect(state.scheduleOpen).toBe(false);
    expect(state.isOpenNow).toBe(true);
    expect(state.orderingAvailable).toBe(true);
  });
});
