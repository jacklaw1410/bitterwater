/**
 * Post-build cleanup for non-indexable targets, run as part of `bun run build`.
 *
 * The checked-in `static/sitemap.xml` and indexable `static/robots.txt` are copied into every build
 * by SvelteKit's static handling. Indexable builds ship them as-is. Non-indexable builds (GitHub
 * Pages, local) must never advertise the custom-domain sitemap, so this step — the only post-build
 * sitemap step in the build chain — deletes `build/sitemap.xml` and strips `Sitemap:` lines from
 * `build/robots.txt`. Generation itself lives in `scripts/generate-sitemap.ts` and writes `static/`
 * directly.
 *
 * Usage: bun scripts/strip-sitemap.ts
 */

import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { resolveIndexable } from '../src/lib/build-config.ts';
import { stripSitemapLines } from '../src/lib/sitemap.ts';

const build = join(import.meta.dirname, '..', 'build');

if (resolveIndexable(process.env.SITE_INDEXABLE)) {
  console.log('sitemap: indexable build, checked-in sitemap pulled via static copy');
  process.exit(0);
}

rmSync(join(build, 'sitemap.xml'), { force: true });

const robotsPath = join(build, 'robots.txt');
if (existsSync(robotsPath)) {
  writeFileSync(robotsPath, stripSitemapLines(readFileSync(robotsPath, 'utf8')), 'utf8');
}

console.log('sitemap: stripped custom-domain sitemap for non-indexable build');
