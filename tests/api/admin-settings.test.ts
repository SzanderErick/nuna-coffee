// @vitest-environment node
import { beforeEach, describe, expect, it } from 'vitest';
import { GET as settingsGet, PATCH as settingsPatch } from '@/app/api/admin/settings/route';
import { resetRateLimits } from '@/lib/api/rate-limit';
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
  });
});
