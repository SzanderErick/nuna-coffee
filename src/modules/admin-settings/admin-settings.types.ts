import type { DeliveryWarningCode } from '@/lib/domain/delivery-warnings';
import type {
  DayBusinessHours,
  StoreManualStatus,
  WeeklyBusinessHours,
} from '@/lib/domain/hours';

export type { StoreManualStatus };

export interface StoreSettingsAdmin {
  storeName: string;
  address: string;
  whatsappNumber: string;
  acceptingOrders: boolean;
  storeStatus: StoreManualStatus;
  businessHours: WeeklyBusinessHours;
  hoursSummary: string;
  testModeForceOpen: boolean;
  deliveryEnabled: boolean;
  deliveryEnabledAt: string | null;
  deliveryWarnings: DeliveryWarningCode[];
  isOpenNow: boolean;
  scheduleOpenNow: boolean;
  orderingAvailable: boolean;
  paymentQrImageUrl: string | null;
  paymentQrUpdatedAt: string | null;
  creatorName: string;
  creatorBio: string;
  updatedAt: string;
  updatedByAuthUserId: string | null;
}

export type { DayBusinessHours, WeeklyBusinessHours };

export interface PaymentQrResponse {
  paymentQrImageUrl: string;
  paymentQrUpdatedAt: string;
}
