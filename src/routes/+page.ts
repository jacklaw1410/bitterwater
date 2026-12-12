import { loadFeatures } from '#lib/features.ts';
import { canonicalUrl } from '#lib/sitemap.ts';

import type { PageLoad } from './$types';

export const load: PageLoad = ({ url }) => ({
  canonical: canonicalUrl(url),
  features: loadFeatures(),
});
