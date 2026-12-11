import type { Picture } from '@sveltejs/enhanced-img';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { collectFeatures, type FeatureModule, type ThumbnailModules } from './features';

const meta = (title: string, description = `${title} description`): FeatureModule => ({
  default: { title, description },
});

const picture = (slug: string): Picture => ({
  sources: { jpeg: `/thumbnails/${slug}-312.jpeg 312w` },
  img: { src: `/thumbnails/${slug}.jpeg`, w: 320, h: 240 },
});

const thumbnails = (...slugs: string[]): ThumbnailModules =>
  Object.fromEntries(
    slugs.map((slug) => [`./assets/thumbnails/${slug}.jpeg`, { default: picture(slug) }]),
  );

describe('collectFeatures', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('derives station data and sorts by title', () => {
    const features = collectFeatures(
      {
        '../routes/gallery/zeta/meta.ts': meta('Alpha'),
        '../routes/gallery/alpha/meta.ts': meta('Zeta'),
      },
      thumbnails('zeta', 'alpha'),
    );

    expect(features.map((feature) => feature.slug)).toEqual(['zeta', 'alpha']);
    expect(features.map((feature) => feature.href)).toEqual(['/gallery/zeta', '/gallery/alpha']);
    expect(features[0]?.metadata).toMatchObject({
      title: 'Alpha',
      description: 'Alpha description',
    });
    expect(features[0]?.metadata.thumbnail.img.src).toContain('/thumbnails/zeta.jpeg');
  });

  it('skips missing and partial metadata with one warning', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    const features = collectFeatures(
      {
        '../routes/gallery/missing/meta.ts': {},
        '../routes/gallery/partial/meta.ts': { default: { title: 'Partial' } },
        '../routes/gallery/nothumb/meta.ts': meta('No Thumb'),
        '../routes/gallery/valid/meta.ts': meta('Valid'),
      },
      thumbnails('valid'),
    );

    expect(features.map((feature) => feature.slug)).toEqual(['valid']);
    expect(warn).toHaveBeenCalledOnce();
    expect(warn.mock.calls[0]?.[0]).toContain('missing, nothumb, partial');
  });
});
