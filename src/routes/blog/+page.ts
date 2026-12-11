import { absoluteUrl, loadPosts } from '#lib/blog.ts';
import { origin } from '#lib/site.ts';

import type { PageLoad } from './$types';

export const load: PageLoad = () => ({
  canonical: absoluteUrl(origin, '/blog'),
  posts: loadPosts(),
});
