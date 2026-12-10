/**
 * Post-build sitemap generator, run as part of `bun run build`.
 *
 * Only the indexable (Workers/root) target emits a sitemap: when `SITE_INDEXABLE` is not `true`
 * this is a no-op, so Pages and local builds never advertise the custom domain. URLs are derived
 * from the prerendered HTML in `build/` — redirect stubs and `404.html` are excluded — and are made
 * absolute with `SITE_ORIGIN`. Re-running is idempotent.
 *
 * Usage: SITE_INDEXABLE=true SITE_ORIGIN=https://www.bitterwater.dev bun
 * scripts/generate-sitemap.ts
 */

import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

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

const fail = (message: string): never => {
  console.error(`sitemap: FAIL - ${message}`);
  process.exit(1);
};

if (!resolveIndexable(process.env.SITE_INDEXABLE)) {
  console.log('sitemap: skipped (SITE_INDEXABLE is not true)');
  process.exit(0);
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

const sitemapUrl = `${base}/sitemap.xml`;
writeFileSync(join(build, 'sitemap.xml'), buildSitemapXml(base, paths), 'utf8');

const robotsPath = join(build, 'robots.txt');
const robots = existsSync(robotsPath)
  ? readFileSync(robotsPath, 'utf8')
  : 'User-agent: *\nDisallow:\n';
writeFileSync(robotsPath, appendSitemapLine(robots, sitemapUrl), 'utf8');

console.log(`sitemap: PASS - ${paths.length} URLs written to build/sitemap.xml (${sitemapUrl})`);
