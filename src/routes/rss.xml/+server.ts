import { buildRssXml, loadPosts } from '#lib/blog.ts';
import { origin } from '#lib/site.ts';

import type { RequestHandler } from './$types';

export const prerender = true;

/** Local and CI builds have no configured origin; the feed still needs absolute links. */
const FALLBACK_ORIGIN = 'http://localhost:4173';

export const GET: RequestHandler = () =>
  new Response(buildRssXml(loadPosts(), origin ?? FALLBACK_ORIGIN), {
    headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' },
  });
