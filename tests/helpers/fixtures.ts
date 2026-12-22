import { DEFAULT_WEEKLY_BUSINESS_HOURS } from '@/lib/domain/hours';
import type { PublicStoreStatus, PublicProduct, MenuResponse } from '@/modules/catalog/catalog.types';
import type { OrderCreatedResponse } from '@/modules/ordering/ordering.types';

export const FIXED_NOW = new Date('2026-12-22T14:30:00.000Z'); // 10:30 in America/La_Paz (UTC-4)

export const sampleStore: PublicStoreStatus = {
  storeName: 'Nuna Coffee',
  address: 'Renato Prada 20, entre Eduardo Pérez y G. Pacheco',
  whatsappNumber: '+59171234567',
  hours: {
    morning: { open: '09:00', close: '12:00' },
    afternoon: { open: '16:00', close: '21:00' },
    timezone: 'America/La_Paz',
    utcOffset: '-04:00',
  },
  weeklyHours: DEFAULT_WEEKLY_BUSINESS_HOURS,
  hoursSummary: '09:00–12:00 y 16:00–21:00',
  isOpenNow: true,
  acceptingOrders: true,
  orderingAvailable: true,
  deliveryEnabled: false,
  paymentQrImageUrl: 'https://example.supabase.co/storage/v1/object/public/payment-qr/current.png?v=1',
  paymentQrUpdatedAt: '2026-12-22T13:00:00.000Z',
  creator: {
    name: 'Perfil del Creador — Nuna Coffee',
    bio: 'Detrás de Nuna Coffee hay una persona apasionada por el café y el servicio cercano en Potosí.',
  },
};

export const latteProduct: PublicProduct = {
  id: '11111111-1111-4111-8111-111111111111',
  categoryId: '22222222-2222-4222-8222-222222222222',
  name: 'Latte',
  slug: 'latte',
  description: 'Espresso con leche vaporizada.',
  basePriceCents: 2000,
  imageUrl: null,
  displayOrder: 1,
  isAvailable: true,
  optionGroups: [
    {
      id: '33333333-3333-4333-8333-333333333333',
      name: 'Tamaño',
      selectionType: 'SINGLE',
      isRequired: true,
      minSelections: 1,
      maxSelections: 1,
      displayOrder: 1,
      options: [
        { id: 'opt-regular', name: 'Regular', priceDeltaCents: 0, isDefault: true, isAvailable: true, displayOrder: 1 },
        { id: 'opt-grande', name: 'Grande', priceDeltaCents: 500, isDefault: false, isAvailable: true, displayOrder: 2 },
      ],
    },
    {
      id: '44444444-4444-4444-8444-444444444444',
      name: 'Extras',
      selectionType: 'MULTI',
      isRequired: false,
      minSelections: 0,
      maxSelections: 2,
      displayOrder: 2,
      options: [
        { id: 'opt-avena', name: 'Leche de avena', priceDeltaCents: 400, isDefault: false, isAvailable: true, displayOrder: 1 },
        { id: 'opt-shot', name: 'Shot extra', priceDeltaCents: 600, isDefault: false, isAvailable: true, displayOrder: 2 },
        { id: 'opt-descafeinado', name: 'Descafeinado', priceDeltaCents: 0, isDefault: false, isAvailable: false, displayOrder: 3 },
      ],
    },
  ],
};

export const cafeProduct: PublicProduct = {
  id: '55555555-5555-4555-8555-555555555555',
  categoryId: '22222222-2222-4222-8222-222222222222',
  name: 'Café del Día',
  slug: 'cafe-del-dia',
  description: 'Nuestro café filtrado de la jornada.',
  basePriceCents: 1500,
  imageUrl: null,
  displayOrder: 2,
  isAvailable: true,
  optionGroups: [],
};

export const coldBrewProduct: PublicProduct = {
  id: '66666666-6666-4666-8666-666666666666',
  categoryId: '77777777-7777-4777-8777-777777777777',
  name: 'Cold Brew',
  slug: 'cold-brew',
  description: 'Café extraído en frío.',
  basePriceCents: 1800,
  imageUrl: null,
  displayOrder: 1,
  isAvailable: false,
  optionGroups: [],
};

export const sampleMenu: MenuResponse = {
  store: sampleStore,
  categories: [
    {
      id: '22222222-2222-4222-8222-222222222222',
      name: 'Calientes',
      slug: 'calientes',
      displayOrder: 1,
      products: [latteProduct, cafeProduct],
    },
    {
      id: '77777777-7777-4777-8777-777777777777',
      name: 'Fríos',
      slug: 'frios',
      displayOrder: 2,
      products: [coldBrewProduct],
    },
  ],
};

export const sampleOrder: OrderCreatedResponse = {
  id: '88888888-8888-4888-8888-888888888888',
  orderNumber: 'N-20261222-001',
  status: 'RECEIVED',
  paymentMethod: 'QR',
  paymentStatus: 'PAYMENT_SUBMITTED',
  fulfillmentType: 'PICKUP',
  pickupTime: '10:30',
  deliveryReference: null,
  notes: 'Sin azúcar',
  currency: 'BOB',
  subtotalCents: 2900,
  totalCents: 2900,
  createdAt: '2026-12-22T14:30:00.000Z',
  updatedAt: '2026-12-22T14:30:00.000Z',
  statusUpdatedAt: '2026-12-22T14:30:00.000Z',
  items: [
    {
      id: '99999999-9999-4999-8999-999999999999',
      productId: latteProduct.id,
      productName: 'Latte',
      unitPriceCents: 2900,
      quantity: 1,
      lineTotalCents: 2900,
      notes: null,
      options: [
        { id: 'a1', optionId: 'opt-grande', optionName: 'Grande', priceDeltaCents: 500 },
        { id: 'a2', optionId: 'opt-avena', optionName: 'Leche de avena', priceDeltaCents: 400 },
      ],
    },
  ],
  statusEvents: [
    {
      id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      fromStatus: null,
      toStatus: 'RECEIVED',
      reason: null,
      createdAt: '2026-12-22T14:30:00.000Z',
    },
  ],
  trackingToken: 'abcdefghijklmnopqrstuvwxyzABCDEF',
  trackingUrl: '/order/abcdefghijklmnopqrstuvwxyzABCDEF',
  whatsappUrl:
    'https://wa.me/59171234567?text=Hola%20Nuna%20Coffee%2C%20soy%20Ana%20Quispe.',
};
