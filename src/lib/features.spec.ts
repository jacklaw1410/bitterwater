import type { Picture } from '@sveltejs/enhanced-img';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { collectFeatures, type FeatureModule, type ThumbnailModules } from './features';

const meta = (title: string, createdAt = '2026-01-01', updatedAt?: string): FeatureModule => ({
  default: {
    title,
    description: `${title} description`,
    createdAt,
    ...(updatedAt ? { updatedAt } : {}),
  },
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

  it('derives station data and orders by the customary list, not title or date', () => {
    const features = collectFeatures(
      {
        '../routes/gallery/brownian-motion/meta.ts': meta('Alpha', '2026-12-01', '2026-12-02'),
        '../routes/gallery/copybook/meta.ts': meta('Zeta', '2020-01-01'),
      },
      thumbnails('brownian-motion', 'copybook'),
    );

    expect(features.map((feature) => feature.slug)).toEqual(['copybook', 'brownian-motion']);
    expect(features.map((feature) => feature.href)).toEqual([
      '/gallery/copybook',
      '/gallery/brownian-motion',
    ]);
    expect(features[0]?.metadata).toMatchObject({
      title: 'Zeta',
      description: 'Zeta description',
      createdAt: '2020-01-01',
    });
    expect(features[0]?.metadata).not.toHaveProperty('updatedAt');
    expect(features[1]?.metadata.updatedAt).toBe('2026-12-02');
    expect(features[0]?.metadata.thumbnail.img.src).toContain('/thumbnails/copybook.jpeg');
  });

  it('orders unlisted stations by descending createdAt, title breaking date ties', () => {
    const features = collectFeatures(
      {
        '../routes/gallery/alpha/meta.ts': meta('Alpha', '2026-01-01'),
        '../routes/gallery/zeta/meta.ts': meta('Zeta', '2026-06-01'),
        '../routes/gallery/beta/meta.ts': meta('Beta', '2026-06-01'),
      },
      thumbnails('alpha', 'zeta', 'beta'),
    );

    expect(features.map((feature) => feature.slug)).toEqual(['beta', 'zeta', 'alpha']);
  });

  it('skips missing and partial metadata with one warning', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    const features = collectFeatures(
      {
        '../routes/gallery/missing/meta.ts': {},
        '../routes/gallery/partial/meta.ts': { default: { title: 'Partial' } },
        '../routes/gallery/baddate/meta.ts': {
          default: { title: 'Bad Date', description: 'Bad Date description', createdAt: 'nope' },
        },
        '../routes/gallery/badupdate/meta.ts': meta('Bad Update', '2026-01-01', 'nope'),
        '../routes/gallery/nothumb/meta.ts': meta('No Thumb'),
        '../routes/gallery/valid/meta.ts': meta('Valid'),
      },
      thumbnails('valid'),
    );

    expect(features.map((feature) => feature.slug)).toEqual(['valid']);
    expect(warn).toHaveBeenCalledOnce();
    expect(warn.mock.calls[0]?.[0]).toContain('baddate, badupdate, missing, nothumb, partial');
  });
});
