import { error } from '@sveltejs/kit';

import { absoluteUrl, loadPostComponent, loadPosts } from '#lib/blog.ts';
import { origin } from '#lib/site.ts';

import type { PageLoad, EntryGenerator } from './$types';

export const entries: EntryGenerator = () => loadPosts().map((post) => ({ slug: post.slug }));

export const load: PageLoad = async ({ params }) => {
  const found = await loadPostComponent(params.slug);
  if (!found) error(404, 'Post not found');

  return {
    ...found,
    canonical: absoluteUrl(origin, `/blog/${found.post.slug}`),
  };
};
