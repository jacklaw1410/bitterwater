import { afterEach, describe, expect, it, vi } from 'vite-plus/test';

import { collectFeatures, type FeatureModule } from './features';

const meta = (title: string, description = `${title} description`): FeatureModule => ({
  default: { title, description },
});

describe('collectFeatures', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('derives station data and sorts by title', () => {
    const features = collectFeatures({
      '../routes/gallery/zeta/meta.ts': meta('Alpha'),
      '../routes/gallery/alpha/meta.ts': meta('Zeta'),
    });

    expect(features.map((feature) => feature.slug)).toEqual(['zeta', 'alpha']);
    expect(features.map((feature) => feature.href)).toEqual(['/gallery/zeta', '/gallery/alpha']);
    expect(features[0]?.metadata).toMatchObject({
      title: 'Alpha',
      description: 'Alpha description',
    });
    expect(features[0]?.metadata.thumbnail).toContain('/thumbnails/zeta.jpeg');
  });

  it('skips missing and partial metadata with one warning', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    const features = collectFeatures({
      '../routes/gallery/missing/meta.ts': {},
      '../routes/gallery/partial/meta.ts': { default: { title: 'Partial' } },
      '../routes/gallery/valid/meta.ts': meta('Valid'),
    });

    expect(features.map((feature) => feature.slug)).toEqual(['valid']);
    expect(warn).toHaveBeenCalledOnce();
    expect(warn.mock.calls[0]?.[0]).toContain('missing, partial');
  });
});
