import { readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import sharp from 'sharp';

const COVER_DIR = './src/lib/assets/cover-flow';
const OUTPUT_PATH = join(COVER_DIR, 'lqip.json');

/** Placeholder width in pixels; displayed blurred underneath the full cover while it loads. */
const LQIP_WIDTH = 24;
const LQIP_QUALITY = 30;

/**
 * Generate inline LQIP data URLs for every cover, keyed by filename.
 *
 * Data URLs (not files) so placeholders paint with the first HTML — no extra request, no empty
 * container flash. Run when cover art changes: `bun scripts/generate-lqip.ts`, then commit
 * `lqip.json`.
 */
const generateLqip = async () => {
  const names = (await readdir(COVER_DIR))
    .filter((name) => /^image_\d+\.jpeg$/.test(name))
    .sort((a, b) => Number(a.match(/\d+/)?.[0]) - Number(b.match(/\d+/)?.[0]));

  const placeholders: Record<string, string> = {};

  for (const name of names) {
    const buffer = await sharp(join(COVER_DIR, name))
      .resize(LQIP_WIDTH, LQIP_WIDTH, { fit: 'inside' })
      .webp({ quality: LQIP_QUALITY })
      .toBuffer();
    placeholders[name] = `data:image/webp;base64,${buffer.toString('base64')}`;
    console.log(`LQIP for ${name}: ${placeholders[name].length} chars`);
  }

  await writeFile(OUTPUT_PATH, `${JSON.stringify(placeholders, null, 2)}\n`);
  console.log(`Wrote ${Object.keys(placeholders).length} placeholders to ${OUTPUT_PATH}`);
};

generateLqip().catch((error) => {
  console.error('Error generating LQIPs:', error);
  process.exit(1);
});
