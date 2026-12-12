import { parseHTML } from 'linkedom';
import TurndownService from 'turndown';

/**
 * Markdown twin generation: convert prerendered HTML pages and blog `.svx` sources into the
 * Markdown documents served to agents (see the Worker in `worker.ts`). Pure functions only; the
 * build script (`scripts/generate-markdown.ts`) owns file IO.
 */

export interface PageExtract {
  title?: string;
  description?: string;
  /** Main-content HTML with page chrome and controls removed. */
  bodyHtml: string;
  /** True when the content contains canvas or video demos Markdown cannot represent. */
  interactive: boolean;
}

export interface FrontmatterFields {
  title?: string;
  description?: string;
  date?: string;
  updated?: string;
  tags?: string[];
  image?: string;
  imageAlt?: string;
}

const STRIP_SELECTOR =
  'script, style, nav, header, footer, form, button, svg, iframe, noscript, template';

/**
 * Pull title, description, and main content out of a prerendered page. Standard meta tags win over
 * Open Graph fallbacks, matching how crawlers read the page.
 */
export const extractPage = (html: string): PageExtract => {
  const { document } = parseHTML(html);

  const metaContent = (selector: string): string | undefined => {
    const value = document.querySelector(selector)?.getAttribute('content')?.trim();
    return value ? value : undefined;
  };

  const titleText = document.querySelector('title')?.textContent?.trim();
  const title =
    metaContent('meta[name="title"]') ??
    (titleText ? titleText : undefined) ??
    metaContent('meta[property="og:title"]');
  const description =
    metaContent('meta[name="description"]') ?? metaContent('meta[property="og:description"]');

  const root = document.querySelector('main') ?? document.querySelector('article') ?? document.body;
  const interactive = root?.querySelector('canvas, video') != null;
  root?.querySelectorAll(STRIP_SELECTOR).forEach((element) => element.remove());

  return { title, description, bodyHtml: root?.innerHTML ?? '', interactive };
};

const turndown = new TurndownService({
  headingStyle: 'atx',
  codeBlockStyle: 'fenced',
  bulletListMarker: '-',
  emDelimiter: '_',
});

/** Convert an HTML fragment to Markdown with blank lines collapsed to at most one empty line. */
export const htmlToMarkdown = (bodyHtml: string): string =>
  turndown
    .turndown(bodyHtml)
    .replace(/\n{3,}/g, '\n\n')
    .trim();

/** Render frontmatter fields as a YAML block; values are JSON-quoted, which YAML accepts. */
export const buildFrontmatter = (fields: FrontmatterFields): string => {
  const entries: [string, string | string[] | undefined][] = [
    ['title', fields.title],
    ['description', fields.description],
    ['date', fields.date],
    ['updated', fields.updated],
    ['tags', fields.tags && fields.tags.length > 0 ? fields.tags : undefined],
    ['image', fields.image],
    ['imageAlt', fields.imageAlt],
  ];
  const lines = entries
    .filter((entry): entry is [string, string | string[]] => entry[1] !== undefined)
    .map(([key, value]) => `${key}: ${JSON.stringify(value)}`);
  return lines.length > 0 ? `---\n${lines.join('\n')}\n---` : '---\n---';
};

/** Referral for pages whose substance is interactive media Markdown cannot represent. */
export const interactiveNotice = (path: string): string =>
  `---\n\n> **Interactive page.** The main content of this page is interactive (canvas, video, or JavaScript demos) and is not represented in this Markdown rendering. View the interactive version in a browser: ${path}`;

/**
 * Full Markdown twin for an ordinary prerendered page, or an empty string when the page has no
 * renderable content (the caller then writes no twin and clients fall back to HTML).
 */
export const pageToMarkdown = (html: string, path: string): string => {
  const page = extractPage(html);
  const body = htmlToMarkdown(page.bodyHtml);
  if (body === '' && !page.interactive) return '';
  const parts = [buildFrontmatter({ title: page.title, description: page.description }), body];
  if (page.interactive) parts.push(interactiveNotice(path));
  return `${parts.filter((part) => part.trim() !== '').join('\n\n')}\n`;
};

/** Full Markdown twin for a blog post whose body Markdown is already resolved. */
export const postToMarkdown = (
  post: { metadata: FrontmatterFields },
  bodyMarkdown: string,
): string => `${buildFrontmatter(post.metadata)}\n\n${bodyMarkdown.trim()}\n`;

/** Split leading `.svx` frontmatter from the document body. */
export const splitSvx = (source: string): { frontmatterText: string; body: string } | undefined => {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(source);
  const frontmatterText = match?.[1];
  if (match === null || frontmatterText === undefined) return undefined;
  return { frontmatterText, body: source.slice(match[0].length) };
};

const SVX_MARKERS = [
  /<[A-Z][A-Za-z0-9]*/, // Svelte component tag
  /\{[#:@/]/, // Svelte block tag
  /\{\s*[A-Za-z_$][\w$]*(?:\.[\w$]+)*\s*\}/, // Svelte expression
];

/**
 * Author Markdown body from an `.svx` document, or `undefined` when the body uses Svelte
 * components, blocks, or expressions whose meaning only exists once rendered. Script, style, and
 * comment blocks (imports and other mdsvex scaffolding) are stripped first.
 */
export const svxBodyToMarkdown = (body: string): string | undefined => {
  const stripped = body
    .replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, '')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '');
  if (SVX_MARKERS.some((marker) => marker.test(stripped))) return undefined;
  return stripped.replace(/\n{3,}/g, '\n\n').trim();
};
