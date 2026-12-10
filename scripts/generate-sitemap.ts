/**
 * Post-build sitemap step, run as part of `bun run build`.
 *
 * The checked-in `static/sitemap.xml` and the indexable form of `static/robots.txt` (with its
 * `Sitemap:` line) are the source of truth and are copied into every build. This step keeps
 * per-target artifacts honest:
 *
 * - Indexable build (`SITE_INDEXABLE=true`): regenerate `sitemap.xml` from the prerendered HTML in
 *   `build/` (deterministic: sorted URLs, no timestamps) and ensure `robots.txt` declares it. CI
 *   diffs this output against the checked-in files; regenerate them with `bun run
 *   generate:sitemap`.
 * - Non-indexable build (Pages/local): strip the `Sitemap:` line from `build/robots.txt` and delete
 *   `build/sitemap.xml`, so the copied checked-in files never advertise the custom domain from the
 *   Pages target.
 *
 * Redirect stubs and `404.html` are excluded from the URL list. URLs are made absolute with
 * `SITE_ORIGIN`. An optional output-directory argument writes to that directory instead of `build/`
 * (used by the CI drift check).
 *
 * Usage: SITE_INDEXABLE=true SITE_ORIGIN=https://www.bitterwater.dev bun
 * scripts/generate-sitemap.ts [output-dir]
 */

import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

import { resolveIndexable, resolveOrigin } from '../src/lib/build-config.ts';
import {
  appendSitemapLine,
  buildSitemapXml,
  collectSitemapPaths,
  isRedirectPage,
  resolveSitemapOrigin,
  stripSitemapLines,
  type SitemapCandidate,
} from '../src/lib/sitemap.ts';

const root = join(import.meta.dirname, '..');
const build = join(root, 'build');
const outDir = process.argv[2] ? resolve(root, process.argv[2]) : build;

const fail = (message: string): never => {
  console.error(`sitemap: FAIL - ${message}`);
  process.exit(1);
};

if (!existsSync(join(build, 'index.html'))) {
  fail('build/index.html not found; run the build first');
}

if (!resolveIndexable(process.env.SITE_INDEXABLE)) {
  if (process.argv[2]) {
    console.log('sitemap: skipped (output directory given, SITE_INDEXABLE is not true)');
    process.exit(0);
  }
  rmSync(join(build, 'sitemap.xml'), { force: true });
  const robotsPath = join(build, 'robots.txt');
  if (existsSync(robotsPath)) {
    writeFileSync(robotsPath, stripSitemapLines(readFileSync(robotsPath, 'utf8')), 'utf8');
  }
  console.log('sitemap: stripped custom-domain sitemap for non-indexable build');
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

const robotsPath = join(build, 'robots.txt');
const robots = existsSync(robotsPath)
  ? readFileSync(robotsPath, 'utf8')
  : 'User-agent: *\nDisallow:\n';
writeFileSync(join(outDir, 'robots.txt'), appendSitemapLine(robots, sitemapUrl), 'utf8');

console.log(
  `sitemap: PASS - ${paths.length} URLs written to ${relative(root, outDir)}/sitemap.xml (${sitemapUrl})`,
);
