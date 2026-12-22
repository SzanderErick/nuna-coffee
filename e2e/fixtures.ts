import { expect, type Page } from '@playwright/test';

/**
 * E2E specs require the local Supabase stack seeded with `npm run db:seed`
 * and the app running against it. Set E2E_LIVE=1 to run them.
 */
export const E2E_LIVE = process.env.E2E_LIVE === '1';

export function e2eSkipReason(): string {
  return 'Requires local seeded Supabase stack (set E2E_LIVE=1)';
}

export async function expectNoCriticalAxeViolations(page: Page): Promise<void> {
  const { default: AxeBuilder } = await import('@axe-core/playwright');
  const results = await new AxeBuilder({ page }).analyze();
  const serious = results.violations.filter(
    (violation) => violation.impact === 'critical' || violation.impact === 'serious',
  );
  expect(serious).toEqual([]);
}

export async function gotoMenu(page: Page): Promise<void> {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/');
  await expect(
    page.getByRole('heading', { name: 'Café de especialidad en el corazón de Potosí' }),
  ).toBeVisible();
}

export async function loginAdmin(page: Page): Promise<void> {
  const email = process.env.SEED_ADMIN_EMAIL ?? 'admin@nunacoffee.local';
  const password = process.env.SEED_ADMIN_PASSWORD ?? 'change-me-local-admin-password';
  await page.goto('/admin/login');
  await page.getByLabel('Correo electrónico').fill(email);
  await page.getByLabel('Contraseña').fill(password);
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await expect(page).toHaveURL(/\/admin\/orders/);
}

export interface CreatedOrder {
  id: string;
  orderNumber: string;
  trackingToken: string;
}

export async function placePickupCashOrder(page: Page): Promise<CreatedOrder> {
  const menuResponse = await page.request.get('/api/menu');
  expect(menuResponse.ok()).toBeTruthy();
  const menu = (await menuResponse.json()) as {
    categories: Array<{ products: Array<{ id: string; name: string; optionGroups: Array<{ selectionType: string; isRequired: boolean; options: Array<{ id: string; isDefault: boolean }> }> }> }>;
  };
  const product =
    menu.categories.flatMap((category) => category.products).find((item) => item.optionGroups.length > 0) ??
    menu.categories.flatMap((category) => category.products)[0];
  if (!product) throw new Error('No seeded products found');

  const optionIds = product.optionGroups.flatMap((group) => {
    if (!group.isRequired) return [];
    const chosen = group.options.find((option) => option.isDefault) ?? group.options[0];
    return chosen ? [chosen.id] : [];
  });

  const payload = {
    items: [{ productId: product.id, quantity: 1, optionIds }],
    customerName: 'Ana Quispe',
    customerPhone: '71234567',
    fulfillmentType: 'PICKUP',
    pickupTime: '10:30',
    deliveryReference: null,
    notes: null,
    paymentMethod: 'CASH_ON_PICKUP',
  };

  const response = await page.request.post('/api/orders', {
    multipart: { payload: JSON.stringify(payload) },
  });
  expect(response.status()).toBe(201);
  const order = (await response.json()) as CreatedOrder;
  return order;
}
