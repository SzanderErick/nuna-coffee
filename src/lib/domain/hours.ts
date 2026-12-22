import { getLocalMinutes } from './time';

export const STORE_NAME = 'Nuna Coffee';
export const ADDRESS = 'Renato Prada 20, entre Eduardo Pérez y G. Pacheco';
export const CITY = 'Potosí, Bolivia';
export const BUSINESS_TIMEZONE = 'America/La_Paz';
export const UTC_OFFSET = '-04:00';

export const BUSINESS_HOURS = {
  morning: { open: '09:00', close: '12:00' },
  afternoon: { open: '16:00', close: '21:00' },
  timezone: BUSINESS_TIMEZONE,
  utcOffset: UTC_OFFSET,
} as const;

export const MORNING_OPEN_MIN = 9 * 60;
export const MORNING_CLOSE_MIN = 12 * 60;
export const AFTERNOON_OPEN_MIN = 16 * 60;
export const AFTERNOON_CLOSE_MIN = 21 * 60;

/** Open iff 09:00 <= t < 12:00 or 16:00 <= t < 21:00 in America/La_Paz. */
export function isOpenNow(date: Date = new Date()): boolean {
  const minutes = getLocalMinutes(date);
  return (
    (minutes >= MORNING_OPEN_MIN && minutes < MORNING_CLOSE_MIN) ||
    (minutes >= AFTERNOON_OPEN_MIN && minutes < AFTERNOON_CLOSE_MIN)
  );
}

export function isOrderingAvailable(
  settings: { acceptingOrders: boolean },
  date: Date = new Date(),
): boolean {
  return settings.acceptingOrders && isOpenNow(date);
}
