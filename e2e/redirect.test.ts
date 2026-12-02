import * as fs from 'fs';
import * as path from 'path';

import { expect, test } from '@playwright/test';

test('root redirects to the gallery', async ({ page }) => {
  await page.goto('./');

  await expect(page).toHaveURL(/(|\/bitterwater)\/gallery$/);
  await expect(page).toHaveTitle('Bitter Water - Gallery');
  await expect(page.getByRole('heading', { name: 'Welcome to my digital garden' })).toBeVisible();
});

test('built root emits a static redirect', () => {
  const builtRoot = path.resolve(process.cwd(), 'build/index.html');
  test.skip(!fs.existsSync(builtRoot), 'requires a production build');

  const html = fs.readFileSync(builtRoot, 'utf8');

  expect(html).toContain('http-equiv="refresh"');
  expect(html).toMatch(/(?:url=|location\.href=")(?:\.\/|\/bitterwater\/)gallery/);
});
