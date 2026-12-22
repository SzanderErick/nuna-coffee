import { getLocalMinutes, getLocalWeekday } from './time';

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

export type StoreManualStatus = 'AUTO' | 'OPEN' | 'CLOSED';
export type IsoWeekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface BusinessInterval {
  open: string;
  close: string;
}

export interface DayBusinessHours {
  day: IsoWeekday;
  closed: boolean;
  intervals: BusinessInterval[];
}

export type WeeklyBusinessHours = DayBusinessHours[];

export const WEEKDAY_LABELS: Record<IsoWeekday, string> = {
  1: 'Lunes',
  2: 'Martes',
  3: 'Miércoles',
  4: 'Jueves',
  5: 'Viernes',
  6: 'Sábado',
  7: 'Domingo',
};

const SHORT_WEEKDAY_LABELS: Record<IsoWeekday, string> = {
  1: 'Lun',
  2: 'Mar',
  3: 'Mié',
  4: 'Jue',
  5: 'Vie',
  6: 'Sáb',
  7: 'Dom',
};

const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

export function isValidTime(value: string): boolean {
  return TIME_REGEX.test(value);
}

export function parseTimeToMinutes(value: string): number | null {
  if (!isValidTime(value)) return null;
  const [hour, minute] = value.split(':').map(Number);
  return (hour ?? 0) * 60 + (minute ?? 0);
}

export function createDefaultWeeklyBusinessHours(): WeeklyBusinessHours {
  return ([1, 2, 3, 4, 5, 6, 7] as IsoWeekday[]).map((day) => ({
    day,
    closed: false,
    intervals: [
      { open: BUSINESS_HOURS.morning.open, close: BUSINESS_HOURS.morning.close },
      { open: BUSINESS_HOURS.afternoon.open, close: BUSINESS_HOURS.afternoon.close },
    ],
  }));
}

export const DEFAULT_WEEKLY_BUSINESS_HOURS: WeeklyBusinessHours =
  createDefaultWeeklyBusinessHours();

function normalizeInterval(value: unknown): BusinessInterval | null {
  if (!value || typeof value !== 'object') return null;
  const interval = value as Record<string, unknown>;
  const open = typeof interval.open === 'string' ? interval.open.trim() : '';
  const close = typeof interval.close === 'string' ? interval.close.trim() : '';
  const openMin = parseTimeToMinutes(open);
  const closeMin = parseTimeToMinutes(close);
  if (openMin === null || closeMin === null || closeMin <= openMin) return null;
  return { open, close };
}

/**
 * Safely normalizes persisted/partial weekly hours into exactly 7 days
 * (Monday=1..Sunday=7). Missing or malformed days fall back to the default
 * 09:00–12:00 and 16:00–21:00 schedule so reads never fail.
 */
export function normalizeWeeklyBusinessHours(value: unknown): WeeklyBusinessHours {
  const defaults = createDefaultWeeklyBusinessHours();
  if (!Array.isArray(value)) return defaults;
  const byDay = new Map<number, Record<string, unknown>>();
  for (const item of value) {
    if (!item || typeof item !== 'object') continue;
    const record = item as Record<string, unknown>;
    const day = Number(record.day);
    if (Number.isInteger(day) && day >= 1 && day <= 7 && !byDay.has(day)) {
      byDay.set(day, record);
    }
  }
  return ([1, 2, 3, 4, 5, 6, 7] as IsoWeekday[]).map((day) => {
    const fallback = defaults[day - 1] as DayBusinessHours;
    const raw = byDay.get(day);
    if (!raw) return fallback;
    if (raw.closed === true) return { day, closed: true, intervals: [] };
    const rawIntervals = Array.isArray(raw.intervals) ? raw.intervals : [];
    const intervals = rawIntervals
      .map(normalizeInterval)
      .filter((interval): interval is BusinessInterval => interval !== null)
      .sort((a, b) => (parseTimeToMinutes(a.open) ?? 0) - (parseTimeToMinutes(b.open) ?? 0));
    return {
      day,
      closed: false,
      intervals,
    };
  });
}

export function cloneWeeklyBusinessHours(schedule: WeeklyBusinessHours): WeeklyBusinessHours {
  return schedule.map((day) => ({
    day: day.day,
    closed: day.closed,
    intervals: day.intervals.map((interval) => ({ ...interval })),
  }));
}

export function isWithinWeeklySchedule(
  date: Date = new Date(),
  schedule: WeeklyBusinessHours = DEFAULT_WEEKLY_BUSINESS_HOURS,
): boolean {
  const weekday = getLocalWeekday(date) as IsoWeekday;
  const normalized = normalizeWeeklyBusinessHours(schedule);
  const day = normalized.find((item) => item.day === weekday);
  if (!day || day.closed) return false;
  const minutes = getLocalMinutes(date);
  return day.intervals.some((interval) => {
    const open = parseTimeToMinutes(interval.open);
    const close = parseTimeToMinutes(interval.close);
    if (open === null || close === null) return false;
    return minutes >= open && minutes < close;
  });
}

export function formatDayIntervals(intervals: BusinessInterval[]): string {
  if (intervals.length === 0) return 'Cerrado';
  return intervals.map((interval) => `${interval.open}–${interval.close}`).join(' y ');
}

export function formatWeeklyHoursSummary(schedule: WeeklyBusinessHours): string {
  const normalized = normalizeWeeklyBusinessHours(schedule);
  const signatures = normalized.map((day) =>
    day.closed || day.intervals.length === 0
      ? 'closed'
      : day.intervals.map((interval) => `${interval.open}-${interval.close}`).join('|'),
  );
  if (signatures.every((signature) => signature === signatures[0])) {
    if (signatures[0] === 'closed') return 'Cerrado todos los días';
    return formatDayIntervals(normalized[0]?.intervals ?? []);
  }
  const groups: Array<{ start: IsoWeekday; end: IsoWeekday; signature: string }> = [];
  for (const day of normalized) {
    const signature = signatures[day.day - 1] ?? 'closed';
    const last = groups[groups.length - 1];
    if (last && last.signature === signature && last.end + 1 === day.day) {
      last.end = day.day;
    } else {
      groups.push({ start: day.day, end: day.day, signature });
    }
  }
  return groups
    .map((group) => {
      const label =
        group.start === group.end
          ? SHORT_WEEKDAY_LABELS[group.start]
          : `${SHORT_WEEKDAY_LABELS[group.start]}–${SHORT_WEEKDAY_LABELS[group.end]}`;
      if (group.signature === 'closed') return `${label} cerrado`;
      const day = normalized[group.start - 1];
      return `${label} ${formatDayIntervals(day?.intervals ?? [])}`;
    })
    .join(' · ');
}

export interface StoreAvailabilitySettings {
  acceptingOrders: boolean;
  storeStatus?: StoreManualStatus | null;
  businessHours?: WeeklyBusinessHours | null;
  testModeForceOpen?: boolean | null;
}

export function resolveStoreStatus(value: unknown): StoreManualStatus {
  return value === 'OPEN' || value === 'CLOSED' ? value : 'AUTO';
}

export interface StoreOpenState {
  scheduleOpen: boolean;
  isOpenNow: boolean;
  orderingAvailable: boolean;
}

/**
 * Effective store availability in America/La_Paz:
 * - testModeForceOpen forces ordering (explicit test/demo override);
 * - manual OPEN/CLOSED overrides the weekly schedule;
 * - AUTO follows the weekly schedule and still respects acceptingOrders.
 */
export function computeStoreOpenState(
  settings: StoreAvailabilitySettings,
  date: Date = new Date(),
): StoreOpenState {
  const schedule = normalizeWeeklyBusinessHours(settings.businessHours);
  const status = resolveStoreStatus(settings.storeStatus);
  const scheduleOpen = isWithinWeeklySchedule(date, schedule);
  const testMode = settings.testModeForceOpen === true;

  let isOpenNow: boolean;
  if (testMode) isOpenNow = true;
  else if (status === 'OPEN') isOpenNow = true;
  else if (status === 'CLOSED') isOpenNow = false;
  else isOpenNow = scheduleOpen;

  const orderingAvailable =
    testMode || status === 'OPEN'
      ? true
      : status === 'CLOSED'
        ? false
        : settings.acceptingOrders && scheduleOpen;
  return { scheduleOpen, isOpenNow, orderingAvailable };
}

/** Legacy helper: open iff within the default fixed hours in America/La_Paz. */
export function isOpenNow(date: Date = new Date()): boolean {
  return isWithinWeeklySchedule(date, DEFAULT_WEEKLY_BUSINESS_HOURS);
}

export function isOrderingAvailable(
  settings: StoreAvailabilitySettings,
  date: Date = new Date(),
): boolean {
  return computeStoreOpenState(settings, date).orderingAvailable;
}
