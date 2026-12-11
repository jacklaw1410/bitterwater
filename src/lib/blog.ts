import type { RouteId } from '$app/types';
import type { ComponentType } from 'svelte';

import { escapeXml } from './sitemap.ts';

/**
 * Blog post data.
 *
 * Posts are `.svx` documents under `src/content/blog/`. This module discovers only their
 * frontmatter metadata, so the index, feed, and route generation never import post bodies. Post
 * components load lazily, one per post page, through `loadPostComponent`.
 */

export interface PostMetadata {
  title: string;
  description: string;
  /** Publication date, `YYYY-MM-DD`. */
  date: string;
  /** Last substantive edit date, `YYYY-MM-DD`, when known. */
  updated?: string;
  tags: string[];
  /** Root-relative static asset path for the social card image, when set. */
  image?: string;
  imageAlt?: string;
}

export interface Post {
  slug: string;
  href: RouteId;
  metadata: PostMetadata;
}

export interface PostModule {
  default?: unknown;
}

export type PostComponentLoader = () => Promise<{ default: ComponentType }>;

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const isValidDate = (value: unknown): value is string =>
  typeof value === 'string' && DATE_PATTERN.test(value) && !Number.isNaN(Date.parse(value));

const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === 'string');

const isPostMetadata = (value: unknown): value is PostMetadata & { draft?: boolean } => {
  if (typeof value !== 'object' || value === null) return false;

  const metadata = value as Partial<Record<string, unknown>>;
  if (metadata.draft !== undefined && typeof metadata.draft !== 'boolean') return false;
  if (typeof metadata.title !== 'string' || metadata.title.trim() === '') return false;
  if (typeof metadata.description !== 'string' || metadata.description.trim() === '') return false;
  if (!isValidDate(metadata.date)) return false;
  if (metadata.updated !== undefined && !isValidDate(metadata.updated)) return false;
  if (metadata.tags !== undefined && !isStringArray(metadata.tags)) return false;
  if (metadata.image !== undefined && typeof metadata.image !== 'string') return false;
  if (metadata.imageAlt !== undefined && typeof metadata.imageAlt !== 'string') return false;

  return true;
};

/** Absolute URL for a root-relative path under `origin`; `undefined` when no origin is configured. */
export const absoluteUrl = (origin: string | undefined, path: string): string | undefined =>
  origin ? `${origin}${path.startsWith('/') ? path : `/${path}`}` : undefined;

/**
 * Build the published post list from eagerly loaded metadata modules, newest first.
 *
 * Drafts are excluded everywhere (index, feed, prerender entries). Invalid documents are skipped
 * together in one warning. Tests pass a fixture map; the routes use the real globs below.
 */
export const collectPosts = (modules: Record<string, PostModule>): Post[] => {
  const posts: Post[] = [];
  const skipped: string[] = [];

  for (const [path, module] of Object.entries(modules)) {
    const slug =
      path
        .split('/')
        .at(-1)
        ?.replace(/\.svx$/, '') ?? path;

    if (!isPostMetadata(module.default)) {
      skipped.push(slug);
      continue;
    }

    if (module.default.draft) continue;

    const { draft: _draft, tags, ...rest } = module.default;

    posts.push({
      slug,
      href: `/blog/${slug}` as RouteId,
      metadata: { ...rest, tags: tags ?? [] },
    });
  }

  if (skipped.length > 0) {
    console.warn(`Skipping blog posts with invalid metadata: ${skipped.sort().join(', ')}`);
  }

  return posts.sort(
    (a, b) =>
      b.metadata.date.localeCompare(a.metadata.date) ||
      a.metadata.title.localeCompare(b.metadata.title, 'en'),
  );
};

/** Format a `YYYY-MM-DD` post date for display, in UTC so the day never shifts by timezone. */
export const formatPostDate = (date: string): string =>
  new Intl.DateTimeFormat('en', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${date}T00:00:00Z`));

/** Render the RSS 2.0 feed for the published posts. `origin` must be absolute with no path. */
export const buildRssXml = (posts: readonly Post[], origin: string): string => {
  const base = origin.replace(/\/+$/, '');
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
