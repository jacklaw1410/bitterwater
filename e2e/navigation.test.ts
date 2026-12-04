import { expect, test } from '@playwright/test';

test('navigation header', async ({ page }) => {
  await page.goto('./');
  await page.evaluate(() => document.fonts.ready);
  await expect(page).toHaveTitle('Bitter Water - Home');
  await expect(page.getByRole('link', { name: 'Bitter Water, home', exact: true })).toBeVisible();

  // The wordmark is the home link.
  await page.getByRole('link', { name: 'Bitter Water, home', exact: true }).click();
  await expect(page).toHaveURL(/(|\/bitterwater)\/$/);
  await expect(page).toHaveTitle('Bitter Water - Home');
});

test.describe('navigation header', () => {
  test('dark theme toggles back to light', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('./');
    await page.evaluate(() => document.fonts.ready);

    // The server renders the light-theme toggle; the dark label appears once the client bundle has
    // applied the preferred colour scheme. Waiting for it proves the page is interactive.
    const toggle = page.getByRole('button', { name: 'Switch to light theme' });
    await expect(toggle).toBeVisible({ timeout: 15_000 });
    const dark = await page.screenshot({ fullPage: true, animations: 'disabled' });

    await toggle.click();
    await expect(page.getByRole('button', { name: 'Switch to dark theme' })).toBeVisible();
    const light = await page.screenshot({ fullPage: true, animations: 'disabled' });

    expect(light.equals(dark)).toBe(false);
  });
});
