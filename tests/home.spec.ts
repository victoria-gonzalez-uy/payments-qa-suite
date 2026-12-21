import { test, expect } from '@playwright/test';

test('storefront home loads', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('nav-store-link')).toBeVisible();
});