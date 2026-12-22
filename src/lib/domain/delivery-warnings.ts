import { isWithinWeeklySchedule, type WeeklyBusinessHours } from './hours';

export type DeliveryWarningCode = 'OUTSIDE_BUSINESS_HOURS' | 'ENABLED_OVER_4_HOURS';

export const DELIVERY_WARNING_HOURS = 4;
const FOUR_HOURS_MS = DELIVERY_WARNING_HOURS * 60 * 60 * 1000;

export interface DeliveryWarningInput {
  deliveryEnabled: boolean;
  deliveryEnabledAt: string | Date | null;
  businessHours?: WeeklyBusinessHours | null;
}

export function computeDeliveryWarnings(
  input: DeliveryWarningInput,
  now: Date = new Date(),
): DeliveryWarningCode[] {
  if (!input.deliveryEnabled) return [];
  const warnings: DeliveryWarningCode[] = [];

  const scheduleOpen = input.businessHours
    ? isWithinWeeklySchedule(now, input.businessHours)
    : isWithinWeeklySchedule(now);
  if (!scheduleOpen) {
    warnings.push('OUTSIDE_BUSINESS_HOURS');
  }

  if (input.deliveryEnabledAt) {
    const enabledAt =
      input.deliveryEnabledAt instanceof Date
        ? input.deliveryEnabledAt
        : new Date(input.deliveryEnabledAt);
    if (!Number.isNaN(enabledAt.getTime()) && now.getTime() - enabledAt.getTime() > FOUR_HOURS_MS) {
      warnings.push('ENABLED_OVER_4_HOURS');
    }
  }

  return warnings;
}

/**
 * Rules for StoreSettings.deliveryEnabledAt when toggling delivery:
 * - OFF -> ON sets now()
 * - idempotent ON keeps the existing timestamp (does not reset the 4h timer)
 * - ON -> OFF clears to null
 */
export function computeDeliveryEnabledAtUpdate(
  currentEnabled: boolean,
  currentEnabledAt: string | null,
  nextEnabled: boolean,
  now: Date = new Date(),
): string | null {
  if (nextEnabled) {
    if (!currentEnabled) return now.toISOString();
    return currentEnabledAt;
  }
  return null;
}
