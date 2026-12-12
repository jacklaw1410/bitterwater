/**
 * Edge content negotiation: requests that explicitly accept `text/markdown` receive the
 * build-generated Markdown twin of the page; every other request passes through to the static
 * assets untouched (HTML documents, asset files, redirects, and 404 handling unchanged).
 */

/** Minimal static-assets binding surface the Worker uses to fetch twins and passthroughs. */
export interface AssetsBinding {
  fetch(request: Request): Promise<Response>;
}

/** Bindings available to the Worker (declared in `wrangler.jsonc`). */
export interface Env {
  ASSETS: AssetsBinding;
}

const CONTENT_SIGNAL = 'ai-train=no, search=yes, ai-input=yes';

/**
 * True only for an explicit `text/markdown` media range with quality above zero. Wildcard ranges do
 * not count: browsers send them on ordinary requests, which must keep receiving HTML.
 */
export const wantsMarkdown = (accept: string | null): boolean =>
  (accept ?? '').split(',').some((entry) => {
    const [mediaType, ...params] = entry.split(';');
    if (mediaType?.trim().toLowerCase() !== 'text/markdown') return false;
    const quality = params.map((param) => param.trim()).find((param) => /^q\s*=/i.test(param));
    if (quality === undefined) return true;
    const value = quality.split('=')[1]?.trim();
    return value !== undefined && Number.parseFloat(value) > 0;
  });

/** Asset paths to try for a page path, most specific first. */
export const twinCandidates = (pathname: string): string[] => {
  if (pathname === '/' || pathname === '') return ['/index.md'];
  const trimmed = pathname.replace(/\/+$/, '');
  if (trimmed.endsWith('.html')) return [`${trimmed.slice(0, -'.html'.length)}.md`];
  return [`${trimmed}.md`, `${trimmed}/index.md`];
};

const markdownResponse = async (
  request: Request,
  twin: Response,
  pageUrl: URL,
): Promise<Response> => {
  const body = await twin.arrayBuffer();
  return new Response(request.method === 'HEAD' ? null : body, {
    status: 200,
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      Vary: 'Accept',
      'Cache-Control': 'public, max-age=3600',
      'Content-Signal': CONTENT_SIGNAL,
      Link: `<${pageUrl.origin}${pageUrl.pathname}>; rel="alternate"; type="text/html"; title="Interactive web version"`,
      'x-markdown-tokens': String(Math.floor(body.byteLength / 4)),
    },
  });
};

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (!wantsMarkdown(request.headers.get('accept'))) {
      return env.ASSETS.fetch(request);
    }

    const pageUrl = new URL(request.url);
    for (const candidate of twinCandidates(pageUrl.pathname)) {
      const twin = await env.ASSETS.fetch(new Request(new URL(candidate, pageUrl.origin)));
      if (twin.ok) return markdownResponse(request, twin, pageUrl);
    }

    return env.ASSETS.fetch(request);
  },
};
