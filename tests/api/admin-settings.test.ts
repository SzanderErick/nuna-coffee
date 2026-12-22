// @vitest-environment node
import { beforeEach, describe, expect, it } from 'vitest';
import { GET as settingsGet, PATCH as settingsPatch } from '@/app/api/admin/settings/route';
import { resetRateLimits } from '@/lib/api/rate-limit';
import { createDefaultWeeklyBusinessHours } from '@/lib/domain/hours';
import { mapStoreSettingsAdmin } from '@/modules/admin-settings/admin-settings.service';
import { storeSettingsUpdateSchema } from '@/modules/admin-settings/admin-settings.schemas';
import type { StoreSettingsRow } from '@/lib/supabase/types';

const ENV_KEYS = ['NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_ANON_KEY', 'SUPABASE_SERVICE_ROLE_KEY'];

function boliviaDate(isoLocal: string): Date {
  const [datePart, timePart] = isoLocal.split('T');
  const [hour, minute] = (timePart ?? '00:00').split(':').map(Number);
  const date = new Date(`${datePart}T00:00:00.000Z`);
  date.setUTCHours((hour ?? 0) + 4, minute ?? 0, 0, 0);
  return date;
}

const settingsRow: StoreSettingsRow = {
  id: 1,
  store_name: 'Nuna Coffee',
  address: 'Renato Prada 20, entre Eduardo Pérez y G. Pacheco',
  whatsapp_number: '+59171234567',
  accepting_orders: true,
  delivery_enabled: true,
  delivery_enabled_at: boliviaDate('2026-12-22T09:00').toISOString(),
  payment_qr_image_path: 'current.png',
  payment_qr_image_url: 'https://example.supabase.co/storage/v1/object/public/payment-qr/current.png',
  payment_qr_updated_at: '2026-12-22T13:00:00.000Z',
  creator_name: 'Perfil del Creador — Nuna Coffee',
  creator_bio: 'Café de especialidad en Potosí.',
  updated_at: '2026-12-22T13:00:00.000Z',
  updated_by_auth_user_id: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
};

describe('admin settings API guards, mapping, and schemas', () => {
  beforeEach(() => {
    resetRateLimits();
    for (const key of ENV_KEYS) delete process.env[key];
  });

  it('protects settings endpoints with 401 UNAUTHENTICATED', async () => {
    const getResponse = await settingsGet();
    expect(getResponse.status).toBe(401);
    const patchResponse = await settingsPatch(
      new Request('http://localhost:3000/api/admin/settings', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ acceptingOrders: false }),
      }),
    );
    expect(patchResponse.status).toBe(401);
  });

  it('maps store settings with computed ordering availability, QR cache-buster and delivery warnings', () => {
    const closedNow = boliviaDate('2026-12-22T13:30'); // closed + enabled >4h
    const mapped = mapStoreSettingsAdmin(settingsRow, closedNow);
    expect(mapped.address).toBe('Renato Prada 20, entre Eduardo Pérez y G. Pacheco');
    expect(mapped.isOpenNow).toBe(false);
    expect(mapped.orderingAvailable).toBe(false);
    expect(mapped.deliveryWarnings).toEqual(['OUTSIDE_BUSINESS_HOURS', 'ENABLED_OVER_4_HOURS']);
    expect(mapped.paymentQrImageUrl).toContain('?v=');

    const openNow = boliviaDate('2026-12-22T10:30'); // open and enabled 1.5h
    const openMapped = mapStoreSettingsAdmin(settingsRow, openNow);
    expect(openMapped.isOpenNow).toBe(true);
    expect(openMapped.orderingAvailable).toBe(true);
    expect(openMapped.deliveryWarnings).toEqual([]);

    const paused = mapStoreSettingsAdmin({ ...settingsRow, accepting_orders: false }, openNow);
    expect(paused.orderingAvailable).toBe(false);

    const defaultHours = createDefaultWeeklyBusinessHours();
    const manualOpen = mapStoreSettingsAdmin(
      {
        ...settingsRow,
        accepting_orders: false,
        store_status: 'OPEN',
        business_hours: defaultHours,
      },
      closedNow,
    );
    expect(manualOpen.storeStatus).toBe('OPEN');
    expect(manualOpen.scheduleOpenNow).toBe(false);
    expect(manualOpen.isOpenNow).toBe(true);
    expect(manualOpen.orderingAvailable).toBe(true);

    const manualClosed = mapStoreSettingsAdmin(
      { ...settingsRow, store_status: 'CLOSED', business_hours: defaultHours },
      openNow,
    );
    expect(manualClosed.isOpenNow).toBe(false);
    expect(manualClosed.orderingAvailable).toBe(false);

    const testMode = mapStoreSettingsAdmin(
      {
        ...settingsRow,
        accepting_orders: false,
        store_status: 'CLOSED',
        business_hours: defaultHours,
        test_mode_force_open: true,
      },
      closedNow,
    );
    expect(testMode.testModeForceOpen).toBe(true);
    expect(testMode.isOpenNow).toBe(true);
    expect(testMode.orderingAvailable).toBe(true);

    const customHours = defaultHours.map((day) =>
      day.day === 2 ? { day: 2, closed: true, intervals: [] } : day,
    );
    const closedTuesday = mapStoreSettingsAdmin(
      { ...settingsRow, business_hours: customHours },
      boliviaDate('2026-12-22T10:30'),
    );
    expect(closedTuesday.scheduleOpenNow).toBe(false);
    expect(closedTuesday.orderingAvailable).toBe(false);
    expect(closedTuesday.hoursSummary).toContain('Mar cerrado');
  });

  it('validates settings update payloads and WhatsApp number input', () => {
    expect(storeSettingsUpdateSchema.safeParse({ acceptingOrders: false }).success).toBe(true);
    expect(storeSettingsUpdateSchema.safeParse({ deliveryEnabled: true }).success).toBe(true);
    expect(storeSettingsUpdateSchema.safeParse({ whatsappNumber: '71234567' }).success).toBe(true);
    expect(storeSettingsUpdateSchema.safeParse({ whatsappNumber: '+591 712-34567' }).success).toBe(true);
    expect(storeSettingsUpdateSchema.safeParse({ whatsappNumber: 'abc' }).success).toBe(false);
    expect(storeSettingsUpdateSchema.safeParse({ creatorBio: '' }).success).toBe(false);
    expect(storeSettingsUpdateSchema.safeParse({ creatorBio: 'x'.repeat(601) }).success).toBe(false);
    expect(storeSettingsUpdateSchema.safeParse({ storeName: '' }).success).toBe(false);
    expect(storeSettingsUpdateSchema.safeParse({}).success).toBe(false);
    expect(storeSettingsUpdateSchema.safeParse({ unknown: true }).success).toBe(false);
    expect(storeSettingsUpdateSchema.safeParse({ storeStatus: 'OPEN' }).success).toBe(true);
    expect(storeSettingsUpdateSchema.safeParse({ storeStatus: 'CLOSED' }).success).toBe(true);
    expect(storeSettingsUpdateSchema.safeParse({ storeStatus: 'AUTO' }).success).toBe(true);
    expect(storeSettingsUpdateSchema.safeParse({ storeStatus: 'OTHER' }).success).toBe(false);
    expect(storeSettingsUpdateSchema.safeParse({ testModeForceOpen: true }).success).toBe(true);

    const defaultHours = createDefaultWeeklyBusinessHours();
    expect(storeSettingsUpdateSchema.safeParse({ businessHours: defaultHours }).success).toBe(true);
    expect(
      storeSettingsUpdateSchema.safeParse({ businessHours: defaultHours.slice(0, 6) }).success,
    ).toBe(false);
    const badOrder = defaultHours.map((day) =>
      day.day === 1 ? { ...day, intervals: [{ open: '12:00', close: '09:00' }] } : day,
    );
    expect(storeSettingsUpdateSchema.safeParse({ businessHours: badOrder }).success).toBe(false);
    const overlapping = defaultHours.map((day) =>
      day.day === 1
        ? {
            day: 1,
            closed: false,
            intervals: [
              { open: '09:00', close: '13:00' },
              { open: '12:00', close: '21:00' },
            ],
          }
        : day,
    );
    expect(storeSettingsUpdateSchema.safeParse({ businessHours: overlapping }).success).toBe(false);
    const closedWithNoIntervals = defaultHours.map((day) =>
      day.day === 1 ? { day: 1, closed: true, intervals: [] } : day,
    );
    expect(storeSettingsUpdateSchema.safeParse({ businessHours: closedWithNoIntervals }).success).toBe(
      true,
    );
  });
});
