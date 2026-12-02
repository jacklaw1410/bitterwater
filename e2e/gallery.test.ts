import * as fs from 'fs';
import * as path from 'path';

import { expect, test } from '@playwright/test';

test('Gallery home page', async ({ page }) => {
  await page.goto('gallery');

  await page.evaluate(() => document.fonts.ready);

  await expect(page).toHaveTitle('Bitter Water - Gallery');

  await expect(page.getByRole('heading', { name: 'Welcome to my digital garden' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Explore the Gallery' })).toBeVisible();

  const galleryPath = path.resolve(process.cwd(), 'src/routes/gallery');
  const featureCount = fs
    .readdirSync(galleryPath, { withFileTypes: true })
    .filter((dirent) => dirent.isDirectory()).length;

  const stationLinks = page.locator('.stations .station');
  await expect(stationLinks).toHaveCount(featureCount);
  for (const station of await stationLinks.all()) {
    await expect(station).toBeVisible();
  }

  await page.evaluate(() =>
    Promise.all(document.getAnimations().map((animation) => animation.finished)),
  );

  await expect(page).toHaveScreenshot('gallery-page.png', { fullPage: true });
});
