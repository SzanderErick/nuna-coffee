import { expect, test } from '@playwright/test';
import {
  E2E_LIVE,
  e2eSkipReason,
  expectNoCriticalAxeViolations,
  loginAdmin,
  placePickupCashOrder,
} from './fixtures';

test.describe('US4 — Admin order board', () => {
  test.skip(!E2E_LIVE, e2eSkipReason());

  test('redirects unauthenticated users to admin login', async ({ page }) => {
    await page.goto('/admin/orders');
    await expect(page).toHaveURL(/\/admin\/login/);
    await expect(page.getByRole('heading', { name: 'Acceso administrador' })).toBeVisible();
    await expectNoCriticalAxeViolations(page);
  });

  test('shows new orders, advances status, and rejects invalid transitions', async ({ page }) => {
    const order = await placePickupCashOrder(page);
    await loginAdmin(page);
    await expectNoCriticalAxeViolations(page);

    const card = page.locator('article', { hasText: order.orderNumber }).first();
    await expect(card).toBeVisible({ timeout: 12_000 });
    await card.getByRole('button', { name: 'Iniciar preparación' }).click();
    await expect(card.getByText('En preparación')).toBeVisible();
    await card.getByRole('button', { name: 'Marcar listo' }).click();
    await expect(card.getByText('Listo').first()).toBeVisible();
    await card.getByRole('button', { name: 'Completar' }).click();
    await expect(page.locator('article', { hasText: order.orderNumber }).first()).toContainText('Completado');

    const invalid = await page.request.patch(`/api/admin/orders/${order.id}/status`, {
      data: { toStatus: 'READY' },
    });
    expect(invalid.status()).toBe(409);
    expect((await invalid.json()).error.code).toBe('INVALID_TRANSITION');
  });
});
