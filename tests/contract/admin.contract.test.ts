// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { validateContractResponse } from './contract-validator';
import type { AdminOrderDetail, AdminOrderListResponse } from '@/modules/admin-orders/admin-orders.types';
import type { AdminMenuResponse } from '@/modules/admin-menu/admin-menu.types';
import type { StoreSettingsAdmin } from '@/modules/admin-settings/admin-settings.types';
import { DEFAULT_WEEKLY_BUSINESS_HOURS } from '@/lib/domain/hours';

const iso = '2026-12-22T14:30:00.000Z';
const uuid = '88888888-8888-4888-8888-888888888888';

const orderDetail: AdminOrderDetail = {
  id: uuid,
  orderNumber: 'N-20261222-001',
  status: 'PREPARING',
  paymentMethod: 'QR',
  paymentStatus: 'PAYMENT_SUBMITTED',
  fulfillmentType: 'PICKUP',
  pickupTime: '10:30',
  deliveryReference: null,
  notes: null,
  customerName: 'Ana Quispe',
  customerPhone: '+59171234567',
  currency: 'BOB',
  subtotalCents: 2900,
  totalCents: 2900,
  hasPaymentProof: true,
  paymentProofUrl: 'https://example.supabase.co/storage/v1/object/sign/payment-proofs/x?token=abc',
  paymentProofMimeType: 'image/png',
  paymentProofSizeBytes: 1234,
  paymentProofUploadedAt: iso,
  createdAt: iso,
  updatedAt: iso,
  statusUpdatedAt: iso,
  items: [
    {
      id: '99999999-9999-4999-8999-999999999999',
      productId: '11111111-1111-4111-8111-111111111111',
      productName: 'Latte',
      unitPriceCents: 2900,
      quantity: 1,
      lineTotalCents: 2900,
      notes: null,
      options: [
        { id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', optionId: 'opt-grande', optionName: 'Grande', priceDeltaCents: 500 },
      ],
    },
  ],
  statusEvents: [
    {
      id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
      fromStatus: null,
      toStatus: 'RECEIVED',
      reason: null,
      changedByAuthUserId: null,
      changedByEmail: null,
      createdAt: iso,
    },
    {
      id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
      fromStatus: 'RECEIVED',
      toStatus: 'PREPARING',
      reason: null,
      changedByAuthUserId: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
      changedByEmail: 'admin@nunacoffee.local',
      createdAt: iso,
    },
  ],
};

const orderList: AdminOrderListResponse = {
  orders: [
    {
      id: orderDetail.id,
      orderNumber: orderDetail.orderNumber,
      status: orderDetail.status,
      paymentMethod: orderDetail.paymentMethod,
      paymentStatus: orderDetail.paymentStatus,
      fulfillmentType: orderDetail.fulfillmentType,
      pickupTime: orderDetail.pickupTime,
      deliveryReference: orderDetail.deliveryReference,
      notes: orderDetail.notes,
      customerName: orderDetail.customerName,
      customerPhone: orderDetail.customerPhone,
      currency: 'BOB',
      subtotalCents: orderDetail.subtotalCents,
      totalCents: orderDetail.totalCents,
      hasPaymentProof: orderDetail.hasPaymentProof,
      createdAt: orderDetail.createdAt,
      updatedAt: orderDetail.updatedAt,
      statusUpdatedAt: orderDetail.statusUpdatedAt,
      items: orderDetail.items,
    },
  ],
  total: 1,
  limit: 50,
  offset: 0,
  businessDate: '2026-12-22',
};

const adminMenu: AdminMenuResponse = {
  categories: [
    {
      id: '22222222-2222-4222-8222-222222222222',
      name: 'Calientes',
      slug: 'calientes',
      displayOrder: 1,
      isActive: true,
      createdAt: iso,
      updatedAt: iso,
      products: [
        {
          id: '11111111-1111-4111-8111-111111111111',
          categoryId: '22222222-2222-4222-8222-222222222222',
          name: 'Latte',
          slug: 'latte',
          description: 'Espresso con leche vaporizada.',
          basePriceCents: 2000,
          imageUrl: null,
          displayOrder: 1,
          isAvailable: true,
          isActive: true,
          createdAt: iso,
          updatedAt: iso,
          optionGroups: [
            {
              id: '33333333-3333-4333-8333-333333333333',
              productId: '11111111-1111-4111-8111-111111111111',
              name: 'Tamaño',
              selectionType: 'SINGLE',
              isRequired: true,
              minSelections: 1,
              maxSelections: 1,
              displayOrder: 1,
              isActive: true,
              createdAt: iso,
              updatedAt: iso,
              options: [
                {
                  id: '44444444-4444-4444-8444-444444444444',
                  optionGroupId: '33333333-3333-4333-8333-333333333333',
                  name: 'Regular',
                  priceDeltaCents: 0,
                  isDefault: true,
                  isAvailable: true,
                  isActive: true,
                  displayOrder: 1,
                  createdAt: iso,
                  updatedAt: iso,
                },
              ],
            },
          ],
        },
      ],
    },
  ],
};

const adminSettings: StoreSettingsAdmin = {
  storeName: 'Nuna Coffee',
  address: 'Renato Prada 20, entre Eduardo Pérez y G. Pacheco',
  whatsappNumber: '+59171234567',
  acceptingOrders: true,
  storeStatus: 'AUTO',
  businessHours: DEFAULT_WEEKLY_BUSINESS_HOURS,
  hoursSummary: '09:00–12:00 y 16:00–21:00',
  testModeForceOpen: false,
  deliveryEnabled: true,
  deliveryEnabledAt: iso,
  deliveryWarnings: ['OUTSIDE_BUSINESS_HOURS', 'ENABLED_OVER_4_HOURS'],
  isOpenNow: false,
  scheduleOpenNow: false,
  orderingAvailable: false,
  paymentQrImageUrl: 'https://example.supabase.co/storage/v1/object/public/payment-qr/current.png?v=1',
  paymentQrUpdatedAt: iso,
  creatorName: 'Perfil del Creador — Nuna Coffee',
  creatorBio: 'Café de especialidad en Potosí.',
  updatedAt: iso,
  updatedByAuthUserId: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
};

describe('admin OpenAPI contract validation', () => {
  it('validates auth, order list/detail, menu, settings, and QR responses', async () => {
    expect(
      await validateContractResponse('/api/admin/auth/me', 'get', 200, {
        id: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
        email: 'admin@nunacoffee.local',
      }),
    ).toEqual([]);
    expect(await validateContractResponse('/api/admin/orders', 'get', 200, orderList)).toEqual([]);
    expect(await validateContractResponse('/api/admin/orders/{orderId}', 'get', 200, orderDetail)).toEqual([]);
    expect(await validateContractResponse('/api/admin/menu', 'get', 200, adminMenu)).toEqual([]);
    expect(await validateContractResponse('/api/admin/settings', 'get', 200, adminSettings)).toEqual([]);
    expect(
      await validateContractResponse('/api/admin/payment-qr', 'post', 200, {
        paymentQrImageUrl: 'https://example.supabase.co/storage/v1/object/public/payment-qr/current.png?v=1',
        paymentQrUpdatedAt: iso,
      }),
    ).toEqual([]);
  });

  it('validates conflict and validation error envelopes used by admin endpoints', async () => {
    expect(
      await validateContractResponse('/api/admin/orders/{orderId}/status', 'patch', 409, {
        error: {
          code: 'INVALID_TRANSITION',
          message: 'El pedido ya fue actualizado por otra persona.',
          details: { currentStatus: 'PREPARING' },
        },
      }),
    ).toEqual([]);
    expect(
      await validateContractResponse('/api/admin/settings', 'patch', 422, {
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Revisa los campos marcados.',
          fieldErrors: { whatsappNumber: ['Ingresa un número boliviano válido.'] },
        },
      }),
    ).toEqual([]);
  });
});
