import type { DeliveryWarningCode } from '@/lib/domain/delivery-warnings';

export interface StoreSettingsAdmin {
  storeName: string;
  address: string;
  whatsappNumber: string;
  acceptingOrders: boolean;
  deliveryEnabled: boolean;
  deliveryEnabledAt: string | null;
  deliveryWarnings: DeliveryWarningCode[];
  isOpenNow: boolean;
  orderingAvailable: boolean;
  paymentQrImageUrl: string | null;
  paymentQrUpdatedAt: string | null;
  creatorName: string;
  creatorBio: string;
  updatedAt: string;
  updatedByAuthUserId: string | null;
}

export interface PaymentQrResponse {
  paymentQrImageUrl: string;
  paymentQrUpdatedAt: string;
}
