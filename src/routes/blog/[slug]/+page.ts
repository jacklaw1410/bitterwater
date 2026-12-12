import { error } from '@sveltejs/kit';

import { loadPostComponent, loadPosts } from '#lib/blog.ts';
import { canonicalUrl } from '#lib/sitemap.ts';

import type { PageLoad, EntryGenerator } from './$types';

export const entries: EntryGenerator = () => loadPosts().map((post) => ({ slug: post.slug }));

export const load: PageLoad = async ({ params, url }) => {
  const found = await loadPostComponent(params.slug);
  if (!found) error(404, 'Post not found');

  return {
    ...found,
    canonical: canonicalUrl(url),
  };
};
