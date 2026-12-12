import { loadFeatures } from '#lib/features.ts';
import { absoluteUrl, canonicalUrl } from '#lib/site.ts';

import type { PageLoad } from './$types';

export const load: PageLoad = ({ url }) => {
  const canonical = canonicalUrl(url);

  return {
    canonical,
    rssUrl: absoluteUrl(url.origin, `${url.pathname}rss.xml`),
    features: loadFeatures(),
  };
};
