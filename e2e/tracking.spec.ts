import { expect, test } from '@playwright/test';
import {
  E2E_LIVE,
  e2eSkipReason,
  expectNoCriticalAxeViolations,
  loginAdmin,
  placePickupCashOrder,
} from './fixtures';

test.describe('US3 — Customer order tracking', () => {
  test.skip(!E2E_LIVE, e2eSkipReason());

  test('shows generic not found for an invalid tracking token', async ({ page }) => {
    await page.goto('/order/token-invalido');
    await expect(page.getByText('Pedido no encontrado')).toBeVisible();
    await expectNoCriticalAxeViolations(page);
  });

  test('tracks an order and refreshes when the admin advances it', async ({ page, context }) => {
    const order = await placePickupCashOrder(page);
    await page.goto(`/order/${order.trackingToken}`);
    await expect(page.getByText(order.orderNumber).first()).toBeVisible();
    await expect(page.getByText('Recibido').first()).toBeVisible();
    await expectNoCriticalAxeViolations(page);

    const adminPage = await context.newPage();
    await loginAdmin(adminPage);
    const card = adminPage.locator('article', { hasText: order.orderNumber }).first();
    await expect(card).toBeVisible();
    await card.getByRole('button', { name: 'Iniciar preparación' }).click();

    await expect(page.getByText('En preparación').first()).toBeVisible({ timeout: 12_000 });
  });
});
