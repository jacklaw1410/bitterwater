import { loadFeatures } from '#lib/features.ts';
import { canonicalUrl } from '#lib/sitemap.ts';

import type { PageLoad } from './$types';

export const load: PageLoad = ({ url }) => {
  const canonical = canonicalUrl(url);

  return {
    canonical,
    rssUrl: canonical.endsWith('/') ? `${canonical}rss.xml` : `${canonical}/rss.xml`,
    features: loadFeatures(),
  };
};
