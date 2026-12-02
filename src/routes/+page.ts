import { loadFeatures } from '#lib/features.ts';

import type { PageLoad } from './$types';

export const load: PageLoad = () => ({
  features: loadFeatures(),
});
