/**
 * Markdown twin generator. Writes a `.md` twin beside every prerendered page in `build/`, so the
 * Worker can answer `Accept: text/markdown` requests with a clean Markdown rendering at the page
 * URL. Runs automatically at the end of `bun run build`; invoke directly with `bun
 * scripts/generate-markdown.ts` after a build.
 *
 * Ordinary pages render from their prerendered HTML main content. Blog posts render from the author
 * `.svx` source when the body is plain Markdown, falling back to the rendered page when the post
 * uses Svelte components; frontmatter always comes from post metadata. Redirect stubs, `404.html`,
 * and pages with no renderable content produce no twin.
 *
 * Usage: bun scripts/generate-markdown.ts
 */

import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

import { collectPosts, type Post, type PostModule } from '../src/lib/blog-posts.ts';
import {
  extractPage,
  htmlToMarkdown,
  interactiveNotice,
  pageToMarkdown,
  postToMarkdown,
  splitSvx,
  svxBodyToMarkdown,
} from '../src/lib/markdown.ts';
import { collectSitemapPaths, isRedirectPage, type SitemapCandidate } from '../src/lib/sitemap.ts';

const root = join(import.meta.dirname, '..');
const build = join(root, 'build');

const fail = (message: string): never => {
  console.error(`markdown: FAIL - ${message}`);
  process.exit(1);
};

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

/** Published posts keyed by page path, with their `.svx` source for body rendering. */
const postsByPath = new Map<string, { post: Post; source: string }>();
const blogDir = join(root, 'src/content/blog');
if (existsSync(blogDir)) {
  const modules: Record<string, PostModule> = {};
  const sources = new Map<string, string>();
  for (const name of readdirSync(blogDir)
    .filter((entry) => entry.endsWith('.svx'))
    .sort()) {
    const source = readFileSync(join(blogDir, name), 'utf8');
    const split = splitSvx(source);
    let data: unknown;
    if (split) {
      try {
        data = Bun.YAML.parse(split.frontmatterText);
      } catch {
        data = undefined;
      }
    }
    modules[`../content/blog/${name}`] = { default: data };
    sources.set(name, source);
  }
  for (const post of collectPosts(modules)) {
    postsByPath.set(post.href, { post, source: sources.get(`${post.slug}.svx`) ?? '' });
  }
}

const blogTwin = (post: Post, source: string, html: string, path: string): string => {
  const split = splitSvx(source);
  const svxBody = split ? svxBodyToMarkdown(split.body) : undefined;
  if (svxBody) return postToMarkdown(post, svxBody);

  const page = extractPage(html);
  const body = htmlToMarkdown(page.bodyHtml);
  if (body === '' && !page.interactive) return '';
  const rendered = page.interactive ? `${body}\n\n${interactiveNotice(path)}` : body;
  return postToMarkdown(post, rendered);
};

let written = 0;
let skipped = 0;
for (const path of paths) {
  const rel = path === '/' ? 'index.html' : `${path.slice(1)}.html`;
  const html = readFileSync(join(build, rel), 'utf8');
  const entry = postsByPath.get(path);
  const markdown = entry
    ? blogTwin(entry.post, entry.source, html, path)
    : pageToMarkdown(html, path);
  if (markdown === '') {
    skipped += 1;
    continue;
  }
  const twinRel = path === '/' ? 'index.md' : `${path.slice(1)}.md`;
  writeFileSync(join(build, twinRel), markdown, 'utf8');
  written += 1;
}

console.log(`markdown: PASS - ${written} Markdown twins written to build/ (${skipped} skipped)`);
