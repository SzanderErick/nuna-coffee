import { expect, test } from '@playwright/test';
import { E2E_LIVE, e2eSkipReason } from './fixtures';

test.describe('Performance smoke checks', () => {
  test.skip(!E2E_LIVE, e2eSkipReason());

  test('menu becomes interactive within the mobile budget', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    const started = Date.now();
    await page.goto('/');
    await expect(
      page.getByRole('heading', { name: 'Café de especialidad en el corazón de Potosí' }),
    ).toBeVisible();
    await expect(page.getByRole('button', { name: /Personalizar|Agregar al carrito/ }).first()).toBeVisible();
    const elapsed = Date.now() - started;
    // Generous CI threshold; local target is < 2s per plan goals.
    expect(elapsed).toBeLessThan(5000);
  });

  test('health endpoint responds quickly', async ({ request }) => {
    const started = Date.now();
    const response = await request.get('/api/health');
    expect(response.ok()).toBeTruthy();
    expect(Date.now() - started).toBeLessThan(3000);
  });
});
