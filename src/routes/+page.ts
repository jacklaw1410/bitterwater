import { loadFeatures } from '#lib/features.ts';
import { canonicalUrl } from '#lib/sitemap.ts';

import type { PageLoad } from './$types';

export const load: PageLoad = ({ url }) => {
  const canonical = canonicalUrl(url);

  return {
    canonical,
    // The home canonical always ends in '/', so the feed sits directly under it.
    rssUrl: `${canonical}rss.xml`,
    features: loadFeatures(),
  };
};
