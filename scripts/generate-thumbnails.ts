import { mkdir, readdir, writeFile } from 'fs/promises';
import { join } from 'path';

import { chromium } from '@playwright/test';

const THUMBNAIL_DIR = './static/thumbnails';
const BASE_URL = process.env.THUMBNAIL_BASE_URL ?? 'http://localhost:5173';
const MAX_WIDTH = 320;
const QUALITY = 72;
const THUMBNAIL_PLAY_MS = 5000;

interface ThumbnailRecord {
  name: string;
  url: string;
  source: string;
  width: number;
  height: number;
  quality: number;
}

const generateThumbnails = async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });

  await page.addInitScript(() => localStorage.setItem('theme', 'light'));
  await mkdir(THUMBNAIL_DIR, { recursive: true });

  const dirents = await readdir('./src/routes/gallery', { withFileTypes: true });
  const records: ThumbnailRecord[] = [];

  /**
   * The page is already open, so reuse it to downscale the screenshot before writing the file. This
   * keeps the thumbnail near its display size without adding an image dependency.
   */
  const downscale = (png: Buffer) =>
    page.evaluate(
      async ({ source, maxWidth, quality }) => {
        const image = new Image();
        image.src = source;
        await image.decode();

        const scale = Math.min(1, maxWidth / image.naturalWidth);
        const width = Math.round(image.naturalWidth * scale);
        const height = Math.round(image.naturalHeight * scale);

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const context = canvas.getContext('2d');
        if (!context) throw new Error('2D canvas unavailable');

        context.drawImage(image, 0, 0, width, height);
        return { dataUrl: canvas.toDataURL('image/jpeg', quality), width, height };
      },
      {
        source: `data:image/png;base64,${png.toString('base64')}`,
        maxWidth: MAX_WIDTH,
        quality: QUALITY / 100,
      },
    );

  for (const dirent of dirents) {
    if (dirent.isDirectory()) {
      const name = dirent.name;
      const url = `${BASE_URL}/gallery/${name}`;
      const outputPath = join(THUMBNAIL_DIR, `${name}.jpeg`);

      try {
        await page.goto(url, { waitUntil: 'networkidle' });
        await page.evaluate(() => document.fonts.ready);

        // Opt-in: a page can name the animation time its thumbnail should capture. Seeking gives
        // an exact written state without waiting through the whole playback.
        const seekTarget = await page.$('[data-thumbnail-seek]');
        const seekSeconds = await seekTarget?.getAttribute('data-thumbnail-seek');
        if (seekSeconds) {
          const seek = await page.$('input[type="range"][aria-label^="Seek"]');
          if (seek) {
            await seek.evaluate((element, value) => {
              (element as HTMLInputElement).value = String(value);
              element.dispatchEvent(new Event('input', { bubbles: true }));
              element.dispatchEvent(new Event('change', { bubbles: true }));
            }, seekSeconds);
            await page.waitForTimeout(120);
          }
        } else {
          // Opt-in: a page can mark a control that starts its animation. Without this, paused
          // visualizations photograph as empty states.
          const playTrigger = await page.$('[data-thumbnail-play]');
          if (playTrigger) {
            await playTrigger.click();
            await page.waitForTimeout(THUMBNAIL_PLAY_MS);
          }
        }

        const targetElement = await page.$('[data-thumbnail-target]');
        const source = targetElement ? '[data-thumbnail-target]' : 'full page';
        const png = targetElement
          ? await targetElement.screenshot({ type: 'png' })
          : await page.screenshot({ fullPage: true, type: 'png' });

        const { dataUrl, width, height } = await downscale(png);
        await writeFile(outputPath, Buffer.from(dataUrl.slice(dataUrl.indexOf(',') + 1), 'base64'));

        records.push({ name, url: `/gallery/${name}`, source, width, height, quality: QUALITY });
        console.log(`Generated thumbnail for ${name} at ${outputPath} (${width}x${height})`);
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
        maxWidth: MAX_WIDTH,
        quality: QUALITY,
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
