import type { RouteId } from '$app/types';

/**
 * Pure blog post collection: frontmatter validation and published-post list building.
 *
 * Split from `blog.ts` so build scripts can reuse it outside Vite: this module has no
 * `import.meta.glob` or Svelte imports, and callers inject the metadata module map (routes pass the
 * real globs via `blog.ts`; tests and generators pass fixture maps).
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

/** A published post: slug, route href, and validated frontmatter metadata. */
export interface Post {
  slug: string;
  href: RouteId;
  metadata: PostMetadata;
}

/** A loaded `.svx` module's frontmatter namespace (`?metadata` query), as consumed here. */
export interface PostModule {
  default?: unknown;
}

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

/** Post slug from a `.svx` module path: the basename without its extension. */
export const slugFromPath = (path: string): string =>
  path
    .split('/')
    .at(-1)
    ?.replace(/\.svx$/, '') ?? path;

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
    const slug = slugFromPath(path);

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
