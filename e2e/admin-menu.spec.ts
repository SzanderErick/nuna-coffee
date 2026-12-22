import { expect, test } from '@playwright/test';
import { E2E_LIVE, e2eSkipReason, expectNoCriticalAxeViolations, loginAdmin } from './fixtures';

test.describe('US5 — Admin menu management', () => {
  test.skip(!E2E_LIVE, e2eSkipReason());

  test('shows admin menu with categories, products, and availability toggles', async ({ page }) => {
    await loginAdmin(page);
    await page.goto('/admin/menu');
    await expect(page.getByRole('heading', { name: 'Administrar menú' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Nueva categoría' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Nuevo producto' })).toBeVisible();
    await expect(page.getByText('Calientes').first()).toBeVisible();
    const switches = page.getByRole('switch');
    await expect(switches.first()).toBeVisible();
    await expectNoCriticalAxeViolations(page);
  });
});
