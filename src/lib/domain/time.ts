export const BUSINESS_TIMEZONE = 'America/La_Paz';

export interface LocalDateParts {
  year: string;
  month: string;
  day: string;
  hour: string;
  minute: string;
}

export function getLocalParts(date: Date = new Date()): LocalDateParts {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: BUSINESS_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);

  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? '00';

  return {
    year: get('year'),
    month: get('month'),
    day: get('day'),
    hour: get('hour') === '24' ? '00' : get('hour'),
    minute: get('minute'),
  };
}

/** YYYYMMDD in America/La_Paz */
export function getBusinessDateKey(date: Date = new Date()): string {
  const { year, month, day } = getLocalParts(date);
  return `${year}${month}${day}`;
}

/** YYYY-MM-DD in America/La_Paz */
export function getBusinessDateIso(date: Date = new Date()): string {
  const { year, month, day } = getLocalParts(date);
  return `${year}-${month}-${day}`;
}

/** ISO weekday in America/La_Paz: 1=Monday ... 7=Sunday. */
export function getLocalWeekday(date: Date = new Date()): number {
  const { year, month, day } = getLocalParts(date);
  const utcDay = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day))).getUTCDay();
  return utcDay === 0 ? 7 : utcDay;
}

export function getLocalMinutes(date: Date = new Date()): number {
  const { hour, minute } = getLocalParts(date);
  return Number(hour) * 60 + Number(minute);
}

export function formatLocalTime(date: Date | string): string {
  const value = typeof date === 'string' ? new Date(date) : date;
  return new Intl.DateTimeFormat('es-BO', {
    timeZone: BUSINESS_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(value);
}

export function formatLocalDateTime(date: Date | string): string {
  const value = typeof date === 'string' ? new Date(date) : date;
  return new Intl.DateTimeFormat('es-BO', {
    timeZone: BUSINESS_TIMEZONE,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(value);
}
