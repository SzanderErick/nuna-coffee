import { apiFetch } from '@/lib/api/client';
import type { DayBusinessHours } from '@/lib/domain/hours';
import type { PaymentQrResponse, StoreSettingsAdmin, StoreManualStatus } from './admin-settings.types';

export interface StoreSettingsUpdatePayload {
  storeName?: string;
  whatsappNumber?: string;
  acceptingOrders?: boolean;
  storeStatus?: StoreManualStatus;
  businessHours?: DayBusinessHours[];
  testModeForceOpen?: boolean;
  deliveryEnabled?: boolean;
  creatorName?: string;
  creatorBio?: string;
}

export function fetchAdminSettings(): Promise<StoreSettingsAdmin> {
  return apiFetch<StoreSettingsAdmin>('/api/admin/settings');
}

export function updateAdminSettingsRequest(
  payload: StoreSettingsUpdatePayload,
): Promise<StoreSettingsAdmin> {
  return apiFetch<StoreSettingsAdmin>('/api/admin/settings', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export async function uploadPaymentQrRequest(file: File): Promise<PaymentQrResponse> {
  const form = new FormData();
  form.append('file', file);
  return apiFetch<PaymentQrResponse>('/api/admin/payment-qr', {
    method: 'POST',
    body: form,
  });
}
