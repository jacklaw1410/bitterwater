import { buildRssXml, loadPosts } from '#lib/blog.ts';
import { absoluteUrl, origin } from '#lib/site.ts';

import type { RequestHandler } from './$types';

export const prerender = true;

export const GET: RequestHandler = ({ url }) => {
  if (!origin) {
    throw new Error(
      'SITE_ORIGIN must be set to build the RSS feed, e.g. SITE_ORIGIN=https://www.bitterwater.dev bun run build',
    );
  }

  // The request URL already carries the target origin and base path.
  const feedBase = absoluteUrl(url.origin, url.pathname.replace(/\/rss\.xml$/, ''));

  return new Response(buildRssXml(loadPosts(), feedBase), {
    headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' },
  });
};
