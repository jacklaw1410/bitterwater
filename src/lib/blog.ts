import type { ComponentType } from 'svelte';

import { collectPosts, type Post, type PostModule } from './blog-posts.ts';
import { escapeXml } from './sitemap.ts';

export {
  collectPosts,
  formatPostDate,
  type Post,
  type PostMetadata,
  type PostModule,
} from './blog-posts.ts';

/**
 * Blog post data.
 *
 * Posts are `.svx` documents under `src/content/blog/`. This module discovers only their
 * frontmatter metadata, so the index, feed, and route generation never import post bodies. Post
 * components load lazily, one per post page, through `loadPostComponent`.
 */

export type PostComponentLoader = () => Promise<{ default: ComponentType }>;

/**
 * Render the RSS 2.0 feed for the published posts. `base` is the absolute feed base URL (origin
 * plus base path, no trailing slash).
 */
export const buildRssXml = (posts: readonly Post[], base: string): string => {
  const lastBuildDate = posts[0]
    ? new Date(`${posts[0].metadata.date}T00:00:00Z`).toUTCString()
    : '';
  const items = posts
    .map((post) => {
      const url = `${base}/blog/${post.slug}`;
      const categories = post.metadata.tags
        .map((tag) => `      <category>${escapeXml(tag)}</category>`)
        .join('\n');
      return [
        '    <item>',
        `      <title>${escapeXml(post.metadata.title)}</title>`,
        `      <link>${escapeXml(url)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(url)}</guid>`,
        `      <pubDate>${new Date(`${post.metadata.date}T00:00:00Z`).toUTCString()}</pubDate>`,
        `      <description>${escapeXml(post.metadata.description)}</description>`,
        ...(categories ? [categories] : []),
        '    </item>',
      ].join('\n');
    })
    .join('\n');

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    '  <channel>',
    '    <title>Bitter Water</title>',
    `    <link>${escapeXml(base)}</link>`,
    '    <description>Notes on experiments in this digital garden.</description>',
    `    <atom:link href="${escapeXml(`${base}/rss.xml`)}" rel="self" type="application/rss+xml" />`,
    ...(lastBuildDate ? [`    <lastBuildDate>${lastBuildDate}</lastBuildDate>`] : []),
    items,
    '  </channel>',
    '</rss>',
    '',
  ]
    .filter((line) => line !== '')
    .join('\n');
};

const metadataModules = import.meta.glob('../content/blog/*.svx', {
  query: '?metadata',
  eager: true,
}) as Record<string, PostModule>;

const componentModules = import.meta.glob('../content/blog/*.svx') as Record<
  string,
  PostComponentLoader
>;

/** Load every published post's metadata without pulling post bodies into the index bundle. */
export const loadPosts = (): Post[] => collectPosts(metadataModules);

/**
 * Load one published post's component by slug, or `undefined` for an unknown or draft slug. The
 * metadata glob and the component glob are keyed by the same file paths.
 */
export const loadPostComponent = async (
  slug: string,
): Promise<{ post: Post; component: ComponentType } | undefined> => {
  const post = loadPosts().find((candidate) => candidate.slug === slug);
  if (!post) return undefined;

  const entry = Object.entries(componentModules).find(
    ([path]) =>
      path
        .split('/')
        .at(-1)
        ?.replace(/\.svx$/, '') === slug,
  );
  if (!entry) return undefined;

  const module = await entry[1]();
  return { post, component: module.default };
};
