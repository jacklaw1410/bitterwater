import * as fs from 'fs';
import * as path from 'path';

import { expect, test } from '@playwright/test';

test('Home gallery page', async ({ page }) => {
  await page.goto('./');

  await page.evaluate(() => document.fonts.ready);

  await expect(page).toHaveTitle('Bitter Water - Home');

  await expect(page.getByRole('heading', { name: 'Welcome to my digital garden' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Explore the Gallery' })).toBeVisible();

  const galleryPath = path.resolve(process.cwd(), 'src/routes/gallery');
  const featureCount = fs
    .readdirSync(galleryPath, { withFileTypes: true })
    .filter((dirent) => dirent.isDirectory())
    .filter((dirent) => fs.existsSync(path.join(galleryPath, dirent.name, 'meta.ts'))).length;

  const stationLinks = page.locator('.stations .station');
  await expect(stationLinks).toHaveCount(featureCount);
  for (const station of await stationLinks.all()) {
    await expect(station).toBeVisible();
  }

  await page.evaluate(() =>
    Promise.all(document.getAnimations().map((animation) => animation.finished)),
  );

  await expect(page).toHaveScreenshot('home-page.png', { fullPage: true });
});

test('primary CTA is legible without an underline', async ({ page }) => {
  await page.goto('./');

  await expect(page.getByRole('link', { name: 'Explore the Gallery' })).toHaveCSS(
    'text-decoration-line',
    'none',
  );
});

test('station anchor respects smooth-scroll and reduced-motion preferences', async ({ page }) => {
  await page.goto('./');

  const cta = page.getByRole('link', { name: 'Explore the Gallery' });
  const stations = page.locator('#stations');

  await expect(page.locator('html')).toHaveCSS('scroll-behavior', 'smooth');
  await expect(stations).toHaveCSS('scroll-margin-top', '24px');

  await cta.click();
  await expect(page).toHaveURL(/#stations$/);
  await expect(stations).toBeInViewport();

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('html')).toHaveCSS('scroll-behavior', 'auto');
});

test('home bundle excludes experiment code', () => {
  const html = fs.readFileSync(path.resolve(process.cwd(), 'build/index.html'), 'utf8');
  const scripts = [...html.matchAll(/href="\.\/(_app\/[^"]+\.js)"/g)].map((match) => match[1]);

  expect(scripts.length).toBeGreaterThan(0);

  const source = scripts
    .map((script) => fs.readFileSync(path.resolve(process.cwd(), 'build', script), 'utf8'))
    .join('\n');

  expect(source).not.toMatch(/opencv|paintWorklet|initializeEffects/);
});

test('home hydrates', async ({ page }) => {
  await page.goto('./');

  const html = page.locator('html');
  const initialTheme = await html.getAttribute('data-theme');
  const nextTheme = initialTheme === 'dark' ? 'light' : 'dark';

  await page.getByRole('button', { name: /switch to .* theme/i }).click();
  await expect(html).toHaveAttribute('data-theme', nextTheme);

  const firstStation = page.locator('.stations .station').first();
  const stationHref = await firstStation.getAttribute('href');
  expect(stationHref).toMatch(/\/gallery\//);

  await firstStation.click();
  await expect(page).toHaveURL(new RegExp(`${stationHref}$`));
});

test('Home gallery page on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./');

  await page.evaluate(() => document.fonts.ready);

  await expect(page).toHaveTitle('Bitter Water - Home');
  await expect(page.getByRole('heading', { name: 'Welcome to my digital garden' })).toBeVisible();

  await page.evaluate(() =>
    Promise.all(document.getAnimations().map((animation) => animation.finished)),
  );

  await expect(page).toHaveScreenshot('home-page-mobile.png', { fullPage: true });
});
