import { expect, test } from '@playwright/test';
import { E2E_LIVE, e2eSkipReason, expectNoCriticalAxeViolations, loginAdmin } from './fixtures';

test.describe('US5 — Admin store settings, delivery toggle, QR upload', () => {
  test.skip(!E2E_LIVE, e2eSkipReason());

  test('shows settings sections, address, hours, and toggles delivery', async ({ page }) => {
    await loginAdmin(page);
    await page.goto('/admin/settings');
    await expect(page.getByRole('heading', { name: 'Configuración de la tienda' })).toBeVisible();
    await expect(page.getByText(/Renato Prada 20, entre Eduardo Pérez y G\. Pacheco/)).toBeVisible();
    await expect(page.getByText(/09:00–12:00 y 16:00–21:00/).first()).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Imagen QR de pago' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Nosotros / Perfil del Creador' })).toBeVisible();

    const toggle = page.getByRole('switch');
    const before = await toggle.getAttribute('aria-checked');
    await toggle.click();
    await expect(toggle).not.toHaveAttribute('aria-checked', before ?? 'false', { timeout: 10_000 });
    await expectNoCriticalAxeViolations(page);
  });
});
