/** One prerendered HTML file found in the build output. */
export interface SitemapCandidate {
  /** POSIX-style path relative to the build root, e.g. `gallery/pixelation.html`. */
  filePath: string;
  /** Whether the file is a prerendered redirect stub rather than a page. */
  redirect: boolean;
}

/** Prerendered pages carry `<meta http-equiv="refresh">` when a route redirects. */
export const isRedirectPage = (html: string): boolean =>
  /http-equiv\s*=\s*["']refresh["']/i.test(html);

const toUrlPath = (filePath: string): string | undefined => {
  const path = filePath.replaceAll('\\', '/').replace(/^\.\//, '');
  if (!path.endsWith('.html')) return undefined;
  if (path === 'index.html') return '/';
  if (path.endsWith('/index.html')) return `/${path.slice(0, -'index.html'.length)}`;
  return `/${path.slice(0, -'.html'.length)}`;
};

/**
 * Derive canonical URL paths from prerendered build files: home first, then the rest sorted.
 * Redirect stubs and the static `404.html` are excluded; no route list is maintained by hand.
 */
export const collectSitemapPaths = (candidates: readonly SitemapCandidate[]): string[] => {
  const paths = new Set<string>();
  for (const { filePath, redirect } of candidates) {
    if (redirect) continue;
    const urlPath = toUrlPath(filePath);
    if (!urlPath || urlPath === '/404') continue;
    paths.add(urlPath);
  }
  return [...paths].sort((a, b) => {
    if (a === '/') return -1;
    if (b === '/') return 1;
    return a.localeCompare(b);
  });
};

/** Normalize an origin to scheme + host, rejecting values with a path component. */
export const resolveSitemapOrigin = (origin: string): string => {
  const url = new URL(origin);
  if (url.pathname !== '/')
    throw new Error(`SITE_ORIGIN must be an origin without a path: ${origin}`);
  return url.origin;
};

/** Escape text for inclusion in XML element content. */
export const escapeXml = (value: string): string =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');

/** YYYY-MM-DD only; anything else is not a usable sitemap `lastmod`. */
const isLastmodDate = (value: string): boolean => /^\d{4}-\d{2}-\d{2}$/.test(value);

/**
 * Repo-relative source paths whose last commit dates a sitemap URL.
 *
 * The root route maps to its own `+page` files only: `src/routes/` also contains every nested
 * route, so querying the directory would attribute nested edits to the home page. Every other URL
 * maps to its route directory, so a gallery station's `meta.ts`, components, and utilities count
 * alongside its `+page.svelte`. Blog posts are the exception: `/blog/<slug>` has no route directory
 * of its own, so it falls back to the shared `src/routes/blog/[slug]` route directory rather than
 * the post's `.svx` file. An empty array (non-absolute path) means no source can be resolved.
 */
export const routeSourcePaths = (path: string): string[] => {
  if (!path.startsWith('/')) return [];
  const segments = path.replace(/\/+$/, '').slice(1).split('/').filter(Boolean);
  if (segments.length === 0) return ['src/routes/+page.svelte', 'src/routes/+page.ts'];
  if (segments[0] === 'blog' && segments.length === 2) return ['src/routes/blog/[slug]'];
  return [`src/routes/${segments.join('/')}`];
};

/**
 * Render a sitemap.xml document with absolute URLs under `origin`. A path present in `lastmods`
 * with a valid YYYY-MM-DD date also carries a `<lastmod>`; missing or invalid dates are omitted so
 * generation never fails over an unresolvable source.
 */
export const buildSitemapXml = (
  origin: string,
  paths: readonly string[],
  lastmods?: ReadonlyMap<string, string>,
): string => {
  const base = resolveSitemapOrigin(origin);
  const urls = paths.map((path) => {
    const lastmod = lastmods?.get(path);
    const stamp = lastmod && isLastmodDate(lastmod) ? `<lastmod>${lastmod}</lastmod>` : '';
    return `  <url><loc>${escapeXml(`${base}${path}`)}</loc>${stamp}</url>`;
  });
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    '</urlset>',
    '',
  ].join('\n');
};

/** Remove every `Sitemap:` declaration from robots.txt content, with one trailing newline. */
export const stripSitemapLines = (robotsTxt: string): string => {
  const lines = robotsTxt.split('\n').filter((line) => !/^sitemap:/i.test(line.trim()));
  while (lines.length > 0 && lines.at(-1) === '') lines.pop();
  return `${lines.join('\n')}\n`;
};

/** Append the `Sitemap:` declaration to robots.txt content, idempotently. */
export const appendSitemapLine = (robotsTxt: string, sitemapUrl: string): string => {
  const line = `Sitemap: ${sitemapUrl}`;
  if (robotsTxt.split('\n').some((existing) => existing.trim() === line)) {
    return robotsTxt.endsWith('\n') ? robotsTxt : `${robotsTxt}\n`;
  }
  const base = robotsTxt.replace(/\n*$/, '\n');
  return `${base}\n${line}\n`;
};
