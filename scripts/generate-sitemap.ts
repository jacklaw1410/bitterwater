/**
 * Sitemap generator. Writes `static/sitemap.xml` and `static/robots.txt` in place — the checked-in
 * files are the source of truth, and SvelteKit's static copy pulls them into `build/` on every
 * build. Run via `bun run generate:sitemap` after adding, removing, or renaming a route.
 *
 * Route discovery reads the prerendered HTML in `build/`, so run a root build first (the
 * `generate:sitemap` script does). Output is deterministic: sorted URLs, no timestamps;
 * regenerating with unchanged routes is byte-identical. Redirect stubs and `404.html` are excluded;
 * URLs are absolute from `SITE_ORIGIN`.
 *
 * An optional output-directory argument writes there instead of `static/` (used by the CI drift
 * check). Build-output cleanup for non-indexable targets lives in `scripts/strip-sitemap.ts`, not
 * here.
 *
 * Usage: SITE_INDEXABLE=true SITE_ORIGIN=https://www.bitterwater.dev bun
 * scripts/generate-sitemap.ts [output-dir]
 */

import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

import { resolveIndexable, resolveOrigin } from '../src/lib/build-config.ts';
import {
  appendSitemapLine,
  buildSitemapXml,
  collectSitemapPaths,
  isRedirectPage,
  resolveSitemapOrigin,
  type SitemapCandidate,
} from '../src/lib/sitemap.ts';

const root = join(import.meta.dirname, '..');
const build = join(root, 'build');
const outDir = process.argv[2] ? resolve(root, process.argv[2]) : join(root, 'static');

const fail = (message: string): never => {
  console.error(`sitemap: FAIL - ${message}`);
  process.exit(1);
};

if (!resolveIndexable(process.env.SITE_INDEXABLE)) {
  fail('generation requires SITE_INDEXABLE=true (use bun run generate:sitemap)');
}

const origin = resolveOrigin(process.env.SITE_ORIGIN);
if (!origin) {
  fail('SITE_INDEXABLE=true requires SITE_ORIGIN for absolute sitemap URLs');
}

const base = (() => {
  try {
    return resolveSitemapOrigin(origin);
  } catch {
    return fail(`SITE_ORIGIN must be an origin without a path: ${origin}`);
  }
})();

if (!existsSync(join(build, 'index.html'))) {
  fail('build/index.html not found; run the build first');
}

const candidates: SitemapCandidate[] = [];
const walk = (dir: string): void => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full);
    } else if (entry.isFile() && entry.name.endsWith('.html')) {
      candidates.push({
        filePath: relative(build, full).split('\\').join('/'),
        redirect: isRedirectPage(readFileSync(full, 'utf8')),
      });
    }
  }
};
walk(build);

const paths = collectSitemapPaths(candidates);
if (!paths.includes('/')) {
  fail('prerendered home page (index.html) not found in build output');
}

mkdirSync(outDir, { recursive: true });

const sitemapUrl = `${base}/sitemap.xml`;
writeFileSync(join(outDir, 'sitemap.xml'), buildSitemapXml(base, paths), 'utf8');

const robotsPath = join(root, 'static', 'robots.txt');
const robots = existsSync(robotsPath)
  ? readFileSync(robotsPath, 'utf8')
  : 'User-agent: *\nDisallow:\n';
writeFileSync(join(outDir, 'robots.txt'), appendSitemapLine(robots, sitemapUrl), 'utf8');

console.log(
  `sitemap: PASS - ${paths.length} URLs written to ${relative(root, outDir)}/sitemap.xml (${sitemapUrl})`,
);
