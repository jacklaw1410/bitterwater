import { expect, test } from '@playwright/test';

test('navigation header', async ({ page }) => {
  await page.goto('./');
  await page.evaluate(() => document.fonts.ready);
  await expect(page).toHaveTitle('Bitter Water - Home');
  await expect(page.getByRole('link', { name: 'Bitter Water, home', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Gallery', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await expect(page.getByRole('link', { name: 'Home', exact: true })).toHaveCount(0);

  const header = page.locator('header');
  await expect(header).toHaveScreenshot('navigation-header.png');

  // The wordmark is the home link.
  await page.getByRole('link', { name: 'Bitter Water, home', exact: true }).click();
  await expect(page).toHaveURL(/(|\/bitterwater)\/$/);
  await expect(page).toHaveTitle('Bitter Water - Home');
});
