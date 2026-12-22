/**
 * Where this build is deployed and how to address it: build-input resolution (base path, origin,
 * version) plus the pure URL and serialization helpers that routes and scripts share.
 */

/**
 * Canonical origin injected by `vite.config.ts` from `SITE_ORIGIN`; `undefined` when the build
 * supplies none. The `typeof` guard keeps this module loadable from `vite.config.ts` itself, where
 * the define does not apply.
 */
export const origin: string | undefined =
  typeof __ORIGIN__ !== 'undefined' ? __ORIGIN__ || undefined : undefined;

/** A SvelteKit base path: the root or a path with one leading slash. */
export type BasePath = `/${string}` | '';

interface SiteEnv {
  BASE_PATH?: string;
  SITE_ORIGIN?: string;
  BUILD_SHA?: string;
  GITHUB_SHA?: string;
}

/** Git state of the build tree, collected on the Node side and passed to `resolveSiteConfig`. */
export interface GitBuildInfo {
  /** Full commit SHA of the local repository HEAD, when git is available. */
  sha?: string;
  /** Whether the build tree has uncommitted changes. */
  dirty?: boolean;
}

/** Resolved build inputs. */
export interface SiteConfig {
  /** SvelteKit base path: the root unless `BASE_PATH` overrides it. */
  base: BasePath;
  /** Canonical origin, or `undefined` when the build supplies none. */
  origin: string | undefined;
  /**
   * Build version marker embedded in served pages: the deployed commit SHA, `-dirty` when
   * uncommitted.
   */
  version: string;
}

/**
 * Resolve SvelteKit's base path from the explicit `BASE_PATH` override: empty or unset resolves to
 * the root; anything else is normalized to one leading slash and no trailing slash.
 */
const resolveBasePath = (basePath: string | undefined): BasePath => {
  if (!basePath?.trim()) return '';

  const path = basePath.trim().replace(/^\/+|\/+$/g, '');
  return path ? (`/${path}` as BasePath) : '';
};

/**
 * Normalize a deployment origin to scheme + host with no trailing slash, or `undefined` when unset
 * or empty. Throws when the value carries a path, query, or fragment: SvelteKit's `paths.origin`
 * must be a bare origin, so a path-bearing `SITE_ORIGIN` fails here with the reason instead of
 * downstream.
 */
export const normalizeOrigin = (value: string | undefined): string | undefined => {
  const trimmed = value?.trim().replace(/\/+$/, '');
  if (!trimmed) return undefined;

  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    throw new Error(`SITE_ORIGIN must be a valid absolute origin: ${value}`);
  }
  if (url.pathname !== '/' || url.search || url.hash) {
    throw new Error(`SITE_ORIGIN must be an origin without a path: ${value}`);
  }
  return url.origin;
};

/**
 * Resolve the build version marker embedded in served pages: the commit SHA being deployed.
 * Resolution order: explicit `BUILD_SHA` override, then `GITHUB_SHA` (set in CI), then the local
 * git HEAD passed in by the caller. Appends `-dirty` when the build tree has uncommitted changes.
 * Falls back to `unknown` when no SHA source is available.
 */
const resolveVersion = (
  env: Pick<SiteEnv, 'BUILD_SHA' | 'GITHUB_SHA'>,
  git?: GitBuildInfo,
): string => {
  const base = env.BUILD_SHA?.trim() || env.GITHUB_SHA?.trim() || git?.sha?.trim() || 'unknown';
  return git?.dirty ? `${base}-dirty` : base;
};

/** Resolve the build inputs: base path, canonical origin, and version. */
export const resolveSiteConfig = (env: SiteEnv, git?: GitBuildInfo): SiteConfig => ({
  base: resolveBasePath(env.BASE_PATH),
  origin: normalizeOrigin(env.SITE_ORIGIN),
  version: resolveVersion(env, git),
});

/** Canonical URL of the current prerendered page, without query or fragment. */
export const canonicalUrl = (url: URL): string => {
  const canonical = new URL(url.href);
  canonical.search = '';
  canonical.hash = '';
  return canonical.href;
};

/**
 * Absolute URL for a root-relative `path` under `origin` (which must satisfy `normalizeOrigin`). An
 * empty path returns the bare origin; this is how feed and sitemap links join the deployment origin
 * and base path in one place.
 */
export const absoluteUrl = (origin: string, path: string): string => {
  const normalized = normalizeOrigin(origin);
  if (!normalized) throw new Error('SITE_ORIGIN must be set to build an absolute URL');

  const suffix = path === '' ? '' : path.startsWith('/') ? path : `/${path}`;
  return `${normalized}${suffix}`;
};

/**
 * Root-relative URL for a static asset, resolving page-relative paths (such as SvelteKit's
 * prerendered `asset()` output) against the current page URL. Keeps nested and trailing-slash pages
 * on the same stable asset URL while preserving a deployment base path.
 */
export const rootRelativeAssetUrl = (assetPath: string, pageUrl: string | URL): string =>
  new URL(assetPath, pageUrl).pathname;

/**
 * Serialize structured data as an inline JSON-LD script tag. Embedded `<` characters are escaped so
 * a value can never close the script element early (e.g. a literal `</script>` in a title).
 */
export const jsonLdScript = (value: unknown): string =>
  `<script type="application/ld+json">${JSON.stringify(value).replaceAll('<', '\\u003c')}</${'script'}>`;
