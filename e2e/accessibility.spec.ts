import { expect, test } from '@playwright/test';
import {
  E2E_LIVE,
  e2eSkipReason,
  expectNoCriticalAxeViolations,
  loginAdmin,
} from './fixtures';

test.describe('Accessibility cross-flow checks', () => {
  test.skip(!E2E_LIVE, e2eSkipReason());

  test('public pages have zero critical/serious axe violations at 360 px and desktop', async ({ page }) => {
    for (const viewport of [
      { width: 360, height: 800 },
      { width: 1280, height: 900 },
    ]) {
      await page.setViewportSize(viewport);
      await page.goto('/');
      await expect(
        page.getByRole('heading', { name: 'Café de especialidad en el corazón de Potosí' }),
      ).toBeVisible();
      await expectNoCriticalAxeViolations(page);

      await page.goto('/checkout');
      await expect(page.getByRole('heading', { name: 'Finalizar pedido' })).toBeVisible();
      await expectNoCriticalAxeViolations(page);

      await page.goto('/nosotros');
      await expect(page.getByRole('heading', { name: 'Perfil del Creador' })).toBeVisible();
      await expectNoCriticalAxeViolations(page);
    }
  });

  test('admin login and main admin pages pass axe checks', async ({ page }) => {
    await page.goto('/admin/login');
    await expectNoCriticalAxeViolations(page);
    await loginAdmin(page);
    await expectNoCriticalAxeViolations(page);
    await page.goto('/admin/menu');
    await expectNoCriticalAxeViolations(page);
    await page.goto('/admin/settings');
    await expectNoCriticalAxeViolations(page);
  });
});
