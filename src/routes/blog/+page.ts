import { resolve } from '$app/paths';
import { redirect } from '@sveltejs/kit';

import { absoluteUrl, loadPosts } from '#lib/blog.ts';
import { origin } from '#lib/site.ts';

import type { PageLoad } from './$types';

export const load: PageLoad = () => {
  const posts = loadPosts();

  // No published posts: the blog does not exist yet and /blog falls back home.
  if (posts.length === 0) redirect(307, resolve('/'));

  return {
    canonical: absoluteUrl(origin, '/blog'),
    posts,
  };
};
