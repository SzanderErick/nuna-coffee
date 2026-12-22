import { expect, test } from '@playwright/test';
import { E2E_LIVE, e2eSkipReason, expectNoCriticalAxeViolations, gotoMenu } from './fixtures';

test.describe('US1 — Menu and storefront', () => {
  test.skip(!E2E_LIVE, e2eSkipReason());

  test('shows store facts, searches, configures Latte, and displays Nosotros', async ({ page }) => {
    await gotoMenu(page);
    await expect(page.getByText(/Renato Prada 20, entre Eduardo Pérez y G\. Pacheco/).first()).toBeVisible();
    await expect(page.getByText('09:00–12:00 y 16:00–21:00').first()).toBeVisible();

    const search = page.getByLabel('Buscar productos');
    await search.fill('cafe');
    await expect(page.getByRole('heading', { name: 'Café del Día' })).toBeVisible();
    await search.fill('zzz');
    await expect(page.getByText('No encontramos productos')).toBeVisible();
    await search.fill('');

    await page.getByRole('button', { name: 'Personalizar' }).first().click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByRole('radio', { name: /Grande/ }).check();
    await expect(page.getByRole('dialog').getByText('Bs 25.00')).toBeVisible();
    await expectNoCriticalAxeViolations(page);
    await page.keyboard.press('Escape');

    await page.goto('/nosotros');
    await expect(page.getByRole('heading', { name: 'Perfil del Creador' })).toBeVisible();
    await expect(page.getByText(/Renato Prada 20/)).toBeVisible();
    await expectNoCriticalAxeViolations(page);
  });
});
