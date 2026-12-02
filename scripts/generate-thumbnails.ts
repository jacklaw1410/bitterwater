import { mkdir, readdir, writeFile } from 'fs/promises';
import { join } from 'path';

import { chromium } from '@playwright/test';

const THUMBNAIL_DIR = './static/thumbnails';
const BASE_URL = process.env.THUMBNAIL_BASE_URL ?? 'http://localhost:5173';

interface ThumbnailRecord {
  name: string;
  url: string;
  source: string;
}

const generateThumbnails = async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });

  await page.addInitScript(() => localStorage.setItem('theme', 'light'));
  await mkdir(THUMBNAIL_DIR, { recursive: true });

  const dirents = await readdir('./src/routes/gallery', { withFileTypes: true });
  const records: ThumbnailRecord[] = [];

  for (const dirent of dirents) {
    if (dirent.isDirectory()) {
      const name = dirent.name;
      const url = `${BASE_URL}/gallery/${name}`;
      const outputPath = join(THUMBNAIL_DIR, `${name}.jpeg`);

      try {
        await page.goto(url, { waitUntil: 'networkidle' });
        await page.evaluate(() => document.fonts.ready);

        const targetElement = await page.$('[data-thumbnail-target]');
        if (targetElement) {
          await targetElement.screenshot({ path: outputPath, type: 'jpeg', quality: 80 });
          records.push({ name, url: `/gallery/${name}`, source: '[data-thumbnail-target]' });
        } else {
          await page.screenshot({ path: outputPath, fullPage: true, type: 'jpeg', quality: 80 });
          records.push({ name, url: `/gallery/${name}`, source: 'full page' });
        }
        console.log(`Generated thumbnail for ${name} at ${outputPath}`);
      } catch (error) {
        console.error(`Failed to generate thumbnail for ${name}:`, error);
        throw error;
      }
    }
  }

  await writeFile(
    join(THUMBNAIL_DIR, 'manifest.json'),
    `${JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        generator: 'scripts/generate-thumbnails.ts',
        command: 'bun run generate:thumbnails',
        theme: 'light',
        viewport: '1280x900',
        thumbnails: records,
      },
      null,
      2,
    )}\n`,
  );

  await browser.close();
};

generateThumbnails().catch((error) => {
  console.error('Error generating thumbnails:', error);
  process.exit(1);
});
