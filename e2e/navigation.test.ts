import { expect, test } from '@playwright/test';

test('navigation header', async ({ page }) => {
  // The root route redirects to the gallery.
  await page.goto('./');
  await page.evaluate(() => document.fonts.ready);
  await expect(page).toHaveURL(/(|\/bitterwater)\/gallery$/);
  await expect(page).toHaveTitle('Bitter Water - Gallery');
  await expect(page.getByRole('link', { name: 'Bitter Water, home', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Gallery', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await expect(page.getByRole('link', { name: 'Home', exact: true })).toHaveCount(0);

  // Visual regression test for the header
  const header = page.locator('header');
  await expect(header).toHaveScreenshot('navigation-header-initial.png');

  await page.goto('gallery');
  await page.evaluate(() => document.fonts.ready);
  await expect(header).toHaveScreenshot('navigation-header-gallery.png');

  // The wordmark goes through the root redirect and lands back on the gallery.
  await page.getByRole('link', { name: 'Bitter Water, home', exact: true }).click();
  await expect(page).toHaveURL(/(|\/bitterwater)\/gallery$/);
  await expect(page).toHaveTitle('Bitter Water - Gallery');
});
