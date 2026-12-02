import * as fs from 'fs';
import * as path from 'path';

import { expect, test } from '@playwright/test';

test('gallery redirects home', async ({ page }) => {
  await page.goto('gallery');

  await expect(page).toHaveURL(/(|\/bitterwater)\/$/);
  await expect(page).toHaveTitle('Bitter Water - Home');
});

test('built gallery redirect targets home', () => {
  const redirectPage = path.resolve(process.cwd(), 'build/gallery.html');

  expect(fs.existsSync(redirectPage)).toBe(true);

  const html = fs.readFileSync(redirectPage, 'utf8');
  expect(html).toContain('location.href="./"');
  expect(html).toContain('content="0;url=./"');
});
