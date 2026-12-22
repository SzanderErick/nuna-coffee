import {
  createDefaultWeeklyBusinessHours,
  normalizeWeeklyBusinessHours,
  resolveStoreStatus,
  type StoreManualStatus,
  type WeeklyBusinessHours,
} from '@/lib/domain/hours';
import { getSupabaseAdmin } from './admin';
import type { StoreSettingsRow } from './types';

/**
 * Fallback persistence used only when the store_settings migration adding
 * store_status/business_hours/test_mode_force_open has not been applied yet.
 * Once the columns exist they are the single source of truth.
 */
export const STORE_CONTROLS_BUCKET = 'store-settings';
export const STORE_CONTROLS_PATH = 'store-controls.json';

export interface StoreControls {
  storeStatus: StoreManualStatus;
  businessHours: WeeklyBusinessHours;
  testModeForceOpen: boolean;
}

export function defaultStoreControls(): StoreControls {
  return {
    storeStatus: 'AUTO',
    businessHours: createDefaultWeeklyBusinessHours(),
    testModeForceOpen: false,
  };
}

export function hasStoreControlColumns(row: StoreSettingsRow): boolean {
  return (
    Object.prototype.hasOwnProperty.call(row, 'store_status') &&
    Object.prototype.hasOwnProperty.call(row, 'business_hours') &&
    Object.prototype.hasOwnProperty.call(row, 'test_mode_force_open')
  );
}

export function extractStoreControls(row: StoreSettingsRow): StoreControls {
  return {
    storeStatus: resolveStoreStatus(row.store_status),
    businessHours: normalizeWeeklyBusinessHours(row.business_hours),
    testModeForceOpen: row.test_mode_force_open === true,
  };
}

function parseFallbackControls(value: unknown): StoreControls | null {
  if (!value || typeof value !== 'object') return null;
  const record = value as Record<string, unknown>;
  return {
    storeStatus: resolveStoreStatus(record.storeStatus),
    businessHours: normalizeWeeklyBusinessHours(record.businessHours),
    testModeForceOpen: record.testModeForceOpen === true,
  };
}

export async function readFallbackStoreControls(): Promise<StoreControls | null> {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase.storage
      .from(STORE_CONTROLS_BUCKET)
      .download(STORE_CONTROLS_PATH);
    if (error || !data) return null;
    return parseFallbackControls(JSON.parse(await data.text()));
  } catch {
    return null;
  }
}

export async function writeFallbackStoreControls(controls: StoreControls): Promise<void> {
  const supabase = getSupabaseAdmin();
  const bytes = new TextEncoder().encode(JSON.stringify(controls));
  const { error } = await supabase.storage
    .from(STORE_CONTROLS_BUCKET)
    .upload(STORE_CONTROLS_PATH, bytes, {
      contentType: 'application/json',
      upsert: true,
    });
  if (error) throw new Error('store_controls_fallback_write_failed');
}

/** Adds fallback control fields to a row that predates migration 0003. */
export async function withStoreControls(row: StoreSettingsRow): Promise<StoreSettingsRow> {
  if (hasStoreControlColumns(row)) return row;
  const fallback = await readFallbackStoreControls();
  if (!fallback) return row;
  return {
    ...row,
    store_status: fallback.storeStatus,
    business_hours: fallback.businessHours,
    test_mode_force_open: fallback.testModeForceOpen,
  };
}
