import { AppError } from '@/lib/domain/errors';
import {
  computeDeliveryEnabledAtUpdate,
  computeDeliveryWarnings,
} from '@/lib/domain/delivery-warnings';
import {
  ADDRESS,
  computeStoreOpenState,
  formatWeeklyHoursSummary,
  normalizeWeeklyBusinessHours,
  resolveStoreStatus,
} from '@/lib/domain/hours';
import { normalizePhone } from '@/lib/domain/normalizers';
import { logEvent } from '@/lib/api/log';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import {
  defaultStoreControls,
  extractStoreControls,
  hasStoreControlColumns,
  readFallbackStoreControls,
  withStoreControls,
  writeFallbackStoreControls,
  type StoreControls,
} from '@/lib/supabase/store-controls';
import { uploadPaymentQr, validateImageFile } from '@/lib/supabase/storage';
import type { StoreSettingsRow } from '@/lib/supabase/types';
import type { AdminUser } from '@/lib/api/auth';
import type { PaymentQrResponse, StoreSettingsAdmin } from './admin-settings.types';
import type { StoreSettingsUpdateInput } from './admin-settings.schemas';

function withCacheBuster(url: string | null, updatedAt: string | null): string | null {
  if (!url) return null;
  if (!updatedAt) return url;
  const version = new Date(updatedAt).getTime();
  const separator = url.includes('?') ? '&' : '?';
  return `${url}${separator}v=${version}`;
}

export function mapStoreSettingsAdmin(row: StoreSettingsRow, now: Date = new Date()): StoreSettingsAdmin {
  const businessHours = normalizeWeeklyBusinessHours(row.business_hours);
  const storeStatus = resolveStoreStatus(row.store_status);
  const testModeForceOpen = row.test_mode_force_open === true;
  const state = computeStoreOpenState(
    {
      acceptingOrders: row.accepting_orders,
      storeStatus,
      businessHours,
      testModeForceOpen,
    },
    now,
  );
  return {
    storeName: row.store_name,
    address: ADDRESS,
    whatsappNumber: row.whatsapp_number,
    acceptingOrders: row.accepting_orders,
    storeStatus,
    businessHours,
    hoursSummary: formatWeeklyHoursSummary(businessHours),
    testModeForceOpen,
    deliveryEnabled: row.delivery_enabled,
    deliveryEnabledAt: row.delivery_enabled_at,
    deliveryWarnings: computeDeliveryWarnings(
      {
        deliveryEnabled: row.delivery_enabled,
        deliveryEnabledAt: row.delivery_enabled_at,
        businessHours,
      },
      now,
    ),
    isOpenNow: state.isOpenNow,
    scheduleOpenNow: state.scheduleOpen,
    orderingAvailable: state.orderingAvailable,
    paymentQrImageUrl: withCacheBuster(row.payment_qr_image_url, row.payment_qr_updated_at),
    paymentQrUpdatedAt: row.payment_qr_updated_at,
    creatorName: row.creator_name,
    creatorBio: row.creator_bio,
    updatedAt: row.updated_at,
    updatedByAuthUserId: row.updated_by_auth_user_id,
  };
}

async function fetchRawSettingsRow(): Promise<StoreSettingsRow> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('store_settings')
    .select('*')
    .eq('id', 1)
    .maybeSingle();
  if (error || !data) throw new AppError('INTERNAL_ERROR');
  return data as StoreSettingsRow;
}

async function fetchSettingsRow(): Promise<StoreSettingsRow> {
  const raw = await fetchRawSettingsRow();
  return withStoreControls(raw);
}

export async function getAdminSettings(now: Date = new Date()): Promise<StoreSettingsAdmin> {
  const row = await fetchSettingsRow();
  return mapStoreSettingsAdmin(row, now);
}

export async function updateAdminSettings(
  admin: AdminUser,
  input: StoreSettingsUpdateInput,
  now: Date = new Date(),
): Promise<StoreSettingsAdmin> {
  const rawCurrent = await fetchRawSettingsRow();
  const columnsAvailable = hasStoreControlColumns(rawCurrent);
  const currentControls: StoreControls = columnsAvailable
    ? extractStoreControls(rawCurrent)
    : ((await readFallbackStoreControls()) ?? defaultStoreControls());
  const nextControls: StoreControls = { ...currentControls };
  let controlsChanged = false;

  const update: Record<string, unknown> = {
    updated_at: now.toISOString(),
    updated_by_auth_user_id: admin.id,
  };

  if (input.storeName !== undefined) update.store_name = input.storeName;
  if (input.acceptingOrders !== undefined) update.accepting_orders = input.acceptingOrders;
  if (input.storeStatus !== undefined) {
    if (columnsAvailable) update.store_status = input.storeStatus;
    nextControls.storeStatus = input.storeStatus;
    controlsChanged = true;
    if (input.storeStatus === 'OPEN') update.accepting_orders = true;
  }
  if (input.businessHours !== undefined) {
    const normalized = normalizeWeeklyBusinessHours(input.businessHours);
    if (columnsAvailable) update.business_hours = normalized;
    nextControls.businessHours = normalized;
    controlsChanged = true;
  }
  if (input.testModeForceOpen !== undefined) {
    if (columnsAvailable) update.test_mode_force_open = input.testModeForceOpen;
    nextControls.testModeForceOpen = input.testModeForceOpen;
    controlsChanged = true;
  }
  if (input.creatorName !== undefined) update.creator_name = input.creatorName;
  if (input.creatorBio !== undefined) update.creator_bio = input.creatorBio;

  if (input.whatsappNumber !== undefined) {
    const normalized = normalizePhone(input.whatsappNumber);
    if (!normalized) {
      throw new AppError('VALIDATION_ERROR', undefined, {
        fieldErrors: { whatsappNumber: ['Ingresa un número boliviano válido (7 u 8 dígitos).'] },
      });
    }
    update.whatsapp_number = normalized;
  }

  if (input.deliveryEnabled !== undefined) {
    update.delivery_enabled = input.deliveryEnabled;
    update.delivery_enabled_at = computeDeliveryEnabledAtUpdate(
      rawCurrent.delivery_enabled,
      rawCurrent.delivery_enabled_at,
      input.deliveryEnabled,
      now,
    );
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('store_settings')
    .update(update)
    .eq('id', 1)
    .select('*')
    .single();
  if (error || !data) throw new AppError('INTERNAL_ERROR');
  const updatedRaw = data as StoreSettingsRow;
  if (!columnsAvailable && controlsChanged) {
    try {
      await writeFallbackStoreControls(nextControls);
    } catch {
      throw new AppError('INTERNAL_ERROR');
    }
  }
  const updated: StoreSettingsRow = columnsAvailable
    ? updatedRaw
    : {
        ...updatedRaw,
        store_status: nextControls.storeStatus,
        business_hours: nextControls.businessHours,
        test_mode_force_open: nextControls.testModeForceOpen,
      };
  logEvent('info', 'admin_settings_updated', {
    adminId: admin.id,
    fields: Object.keys(input),
    storeStatus: updated.store_status,
    testModeForceOpen: updated.test_mode_force_open,
    deliveryEnabled: updated.delivery_enabled,
  });
  return mapStoreSettingsAdmin(updated, now);
}

export async function uploadAdminPaymentQr(
  admin: AdminUser,
  file: File | null,
  now: Date = new Date(),
): Promise<PaymentQrResponse> {
  if (!file) throw new AppError('PROOF_INVALID');
  const validated = validateImageFile(file, true);
  const { path, publicUrl } = await uploadPaymentQr(file, validated);
  const nowIso = now.toISOString();
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('store_settings')
    .update({
      payment_qr_image_path: path,
      payment_qr_image_url: publicUrl,
      payment_qr_updated_at: nowIso,
      updated_at: nowIso,
      updated_by_auth_user_id: admin.id,
    })
    .eq('id', 1)
    .select('*')
    .single();
  if (error || !data) throw new AppError('INTERNAL_ERROR');
  logEvent('info', 'admin_payment_qr_updated', { adminId: admin.id, path });
  return {
    paymentQrImageUrl: withCacheBuster(publicUrl, nowIso) ?? publicUrl,
    paymentQrUpdatedAt: nowIso,
  };
}
