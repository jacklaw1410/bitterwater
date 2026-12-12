import { buildRssXml, loadPosts } from '#lib/blog.ts';
import { origin } from '#lib/site.ts';

import type { RequestHandler } from './$types';

export const prerender = true;

export const GET: RequestHandler = ({ url }) => {
  if (!origin) {
    throw new Error(
      'SITE_ORIGIN must be set to build the RSS feed, e.g. BASE_PATH=/ SITE_ORIGIN=https://www.bitterwater.dev bun run build',
    );
  }

  // The request URL already carries the target origin and base path.
  const base = url.href.replace(/\/rss\.xml$/, '');

  return new Response(buildRssXml(loadPosts(), base), {
    headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' },
  });
};
