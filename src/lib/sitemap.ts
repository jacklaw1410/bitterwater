/** One prerendered HTML file found in the build output. */
export interface SitemapCandidate {
  /** POSIX-style path relative to the build root, e.g. `gallery/pixelation.html`. */
  filePath: string;
  /** Whether the file is a prerendered redirect stub rather than a page. */
  redirect: boolean;
}

/** Canonical URL of the current prerendered page, without query or fragment. */
export const canonicalUrl = (url: URL): string => {
  const canonical = new URL(url.href);
  canonical.search = '';
  canonical.hash = '';
  return canonical.href;
};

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

/** Render a sitemap.xml document with absolute URLs under `origin`. */
export const buildSitemapXml = (origin: string, paths: readonly string[]): string => {
  const base = resolveSitemapOrigin(origin);
  const urls = paths.map((path) => `  <url><loc>${escapeXml(`${base}${path}`)}</loc></url>`);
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
