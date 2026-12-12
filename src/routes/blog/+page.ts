import { resolve } from '$app/paths';
import { redirect } from '@sveltejs/kit';

import { loadPosts } from '#lib/blog.ts';
import { canonicalUrl } from '#lib/sitemap.ts';

import type { PageLoad } from './$types';

export const load: PageLoad = ({ url }) => {
  const posts = loadPosts();

  // No published posts: the blog does not exist yet and /blog falls back home.
  if (posts.length === 0) redirect(307, resolve('/'));

  return {
    canonical: canonicalUrl(url),
    posts,
  };
};
