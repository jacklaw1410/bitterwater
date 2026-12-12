import { loadFeatures } from '#lib/features.ts';
import { canonicalUrl } from '#lib/sitemap.ts';

import type { PageLoad } from './$types';

export const load: PageLoad = ({ url }) => {
  const canonical = canonicalUrl(url);
  const feature = loadFeatures().find((candidate) => candidate.slug === 'brownian-motion');

  return {
    canonical,
    description: feature?.metadata.description,
    ogImage: feature
      ? new URL(feature.metadata.thumbnail.img.src, `${new URL(canonical).origin}/`).href
      : undefined,
  };
};
