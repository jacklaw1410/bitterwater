import { describe, expect, it } from 'vitest';

import worker, { twinCandidates, wantsMarkdown } from '../../worker.ts';

const TWIN_BODY = '# Twin\n\nHello world.';

/** Mock Assets binding: favoured paths serve their bodies, everything else is a missing asset. */
const makeEnv = (bodies: Record<string, string>) => {
  const fetched: string[] = [];
  const env = {
    ASSETS: {
      fetch: async (request: Request): Promise<Response> => {
        const { pathname } = new URL(request.url);
        fetched.push(pathname);
        const body = bodies[pathname];
        return body === undefined
          ? new Response('not found', { status: 404 })
          : new Response(body, { status: 200 });
      },
    },
  };
  return { env, fetched };
};

const htmlEnv = () =>
  makeEnv({
    '/': '<html>home</html>',
    '/gallery/pixelation': '<html>pixelation</html>',
    '/gallery/pixelation/index.md': TWIN_BODY,
    '/index.md': TWIN_BODY,
  });

describe('wantsMarkdown', () => {
  it('accepts an exact text/markdown media range with q>0', () => {
    expect(wantsMarkdown('text/markdown')).toBe(true);
    expect(wantsMarkdown('text/html, application/xhtml+xml, text/markdown;q=0.8')).toBe(true);
    expect(wantsMarkdown('text/markdown; q = 0.5')).toBe(true);
    expect(wantsMarkdown('Text/Markdown')).toBe(true);
  });

  it('rejects missing, wildcard, zero-quality, and lookalike media ranges', () => {
    expect(wantsMarkdown(null)).toBe(false);
    expect(wantsMarkdown('*/*')).toBe(false);
    expect(wantsMarkdown('text/html, */*;q=0.8')).toBe(false);
    expect(wantsMarkdown('text/markdown;q=0')).toBe(false);
    expect(wantsMarkdown('text/markdown; q = 0')).toBe(false);
    expect(wantsMarkdown('text/markdownx')).toBe(false);
  });
});

describe('twinCandidates', () => {
  it('maps document paths to twin asset paths, ignoring trailing slashes', () => {
    expect(twinCandidates('/')).toEqual(['/index.md']);
    expect(twinCandidates('/gallery/pixelation')).toEqual([
      '/gallery/pixelation.md',
      '/gallery/pixelation/index.md',
    ]);
    expect(twinCandidates('/gallery/pixelation/')).toEqual(twinCandidates('/gallery/pixelation'));
    expect(twinCandidates('/gallery/pixelation.html')).toEqual(['/gallery/pixelation.md']);
  });
});

describe('worker fetch', () => {
  it('passes browser requests through to the HTML asset untouched', async () => {
    const { env, fetched } = htmlEnv();
    const response = await worker.fetch(
      new Request('http://localhost:8787/gallery/pixelation', {
        headers: { accept: 'text/html' },
      }),
      env,
    );

    expect(response.status).toBe(200);
    expect(await response.text()).toBe('<html>pixelation</html>');
    expect(fetched).toEqual(['/gallery/pixelation']);
  });

  it('serves the twin with negotiation headers on a Markdown request', async () => {
    const { env } = htmlEnv();
    const response = await worker.fetch(
      new Request('http://localhost:8787/', { headers: { accept: 'text/markdown' } }),
      env,
    );

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('text/markdown; charset=utf-8');
    expect(response.headers.get('vary')).toBe('Accept');
    expect(response.headers.get('content-signal')).toBe('ai-train=no, search=yes, ai-input=yes');
    expect(response.headers.get('link')).toBe(
      '<http://localhost:8787/>; rel="alternate"; type="text/html"; title="Interactive web version"',
    );
    expect(response.headers.get('x-markdown-tokens')).toBe('5');
    expect(await response.text()).toBe(TWIN_BODY);
  });

  it('falls through to the second twin candidate when the first is missing', async () => {
    const { env, fetched } = htmlEnv();
    const response = await worker.fetch(
      new Request('http://localhost:8787/gallery/pixelation', {
        headers: { accept: 'text/markdown' },
      }),
      env,
    );

    expect(response.status).toBe(200);
    expect(await response.text()).toBe(TWIN_BODY);
    expect(fetched).toEqual(['/gallery/pixelation.md', '/gallery/pixelation/index.md']);
  });

  it('falls back to the normal asset response when no twin exists', async () => {
    const { env, fetched } = htmlEnv();
    const response = await worker.fetch(
      new Request('http://localhost:8787/nope', { headers: { accept: 'text/markdown' } }),
      env,
    );

    expect(response.status).toBe(404);
    expect(fetched).toEqual(['/nope.md', '/nope/index.md', '/nope']);
  });

  it('answers HEAD Markdown requests with headers and no body', async () => {
    const { env } = htmlEnv();
    const response = await worker.fetch(
      new Request('http://localhost:8787/', {
        method: 'HEAD',
        headers: { accept: 'text/markdown' },
      }),
      env,
    );

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('text/markdown; charset=utf-8');
    expect(await response.text()).toBe('');
  });
});
