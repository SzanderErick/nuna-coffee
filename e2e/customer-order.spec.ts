import { expect, test } from '@playwright/test';
import { E2E_LIVE, e2eSkipReason, expectNoCriticalAxeViolations, gotoMenu } from './fixtures';

test.describe('US2 — Cart and checkout', () => {
  test.skip(!E2E_LIVE, e2eSkipReason());

  test('adds a configured Latte, persists the cart, and validates checkout fields', async ({ page }) => {
    await gotoMenu(page);
    await page.getByRole('button', { name: 'Personalizar' }).first().click();
    await page.getByRole('radio', { name: /Grande/ }).check();
    await page.getByRole('checkbox', { name: /Leche de avena/ }).check();
    await page.getByRole('button', { name: /Agregar al carrito/ }).click();
    await expect(page.getByLabel(/Carrito, 1 productos/)).toBeVisible();

    await page.reload();
    await expect(page.getByLabel(/Carrito, 1 productos/)).toBeVisible();

    await page.goto('/checkout');
    await expect(page.getByRole('heading', { name: 'Finalizar pedido' })).toBeVisible();
    await expect(page.getByText(/Total a pagar: Bs 29\.00/)).toHaveCount(0);

    await page.getByRole('button', { name: 'Confirmar pedido' }).click();
    await expect(page.getByText('Ingresa tu nombre completo (2 a 60 caracteres).')).toBeVisible();
    await expect(page.getByText('Ingresa un número boliviano válido (7 u 8 dígitos).')).toBeVisible();
    await expectNoCriticalAxeViolations(page);
  });
});
