import { describe, expect, it } from 'vitest';

import {
  appendSitemapLine,
  buildSitemapXml,
  collectSitemapPaths,
  isRedirectPage,
  routeSourcePaths,
  stripSitemapLines,
  type SitemapCandidate,
} from './sitemap';

const page = (filePath: string, redirect = false): SitemapCandidate => ({ filePath, redirect });

describe('collectSitemapPaths', () => {
  it('maps prerendered files to paths with home first', () => {
    expect(
      collectSitemapPaths([
        page('gallery/pixelation.html'),
        page('index.html'),
        page('gallery/brownian-motion.html'),
      ]),
    ).toEqual(['/', '/gallery/brownian-motion', '/gallery/pixelation']);
  });

  it('excludes redirect stubs, the 404 page, and non-HTML files', () => {
    expect(
      collectSitemapPaths([
        page('index.html'),
        page('gallery.html', true),
        page('404.html'),
        page('robots.txt'),
      ]),
    ).toEqual(['/']);
  });

  it('keeps a trailing slash for nested index pages and de-duplicates', () => {
    expect(
      collectSitemapPaths([page('guide/index.html'), page('index.html'), page('index.html')]),
    ).toEqual(['/', '/guide/']);
  });
});

describe('isRedirectPage', () => {
  it('detects prerendered redirect stubs', () => {
    expect(isRedirectPage('<meta http-equiv="refresh" content="0;url=./">')).toBe(true);
    expect(isRedirectPage('<html><title>Home</title></html>')).toBe(false);
  });
});

describe('routeSourcePaths', () => {
  it('maps the home page to its own +page files, not the whole routes directory', () => {
    expect(routeSourcePaths('/')).toEqual(['src/routes/+page.svelte', 'src/routes/+page.ts']);
  });

  it('maps a gallery station to its whole route directory', () => {
    expect(routeSourcePaths('/gallery/pixelation')).toEqual(['src/routes/gallery/pixelation']);
  });

  it('falls back to the [slug] route directory for a blog post', () => {
    expect(routeSourcePaths('/blog/hello-world')).toEqual(['src/routes/blog/[slug]']);
    expect(routeSourcePaths('/blog')).toEqual(['src/routes/blog']);
  });

  it('strips a trailing slash and resolves nothing for a relative path', () => {
    expect(routeSourcePaths('/guide/')).toEqual(['src/routes/guide']);
    expect(routeSourcePaths('gallery/pixelation')).toEqual([]);
  });
});

describe('buildSitemapXml', () => {
  it('emits absolute URLs under the origin', () => {
    expect(buildSitemapXml('https://www.example.dev/', ['/', '/gallery/pixelation'])).toBe(
      [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        '  <url><loc>https://www.example.dev/</loc></url>',
        '  <url><loc>https://www.example.dev/gallery/pixelation</loc></url>',
        '</urlset>',
        '',
      ].join('\n'),
    );
  });

  it('emits <lastmod> only for paths with a valid YYYY-MM-DD date', () => {
    const lastmods = new Map([
      ['/', '2026-12-06'],
      ['/gallery/pixelation', 'not-a-date'],
    ]);
    expect(
      buildSitemapXml(
        'https://www.example.dev',
        ['/', '/gallery/pixelation', '/gallery/copybook'],
        lastmods,
      ),
    ).toBe(
      [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        '  <url><loc>https://www.example.dev/</loc><lastmod>2026-12-06</lastmod></url>',
        '  <url><loc>https://www.example.dev/gallery/pixelation</loc></url>',
        '  <url><loc>https://www.example.dev/gallery/copybook</loc></url>',
        '</urlset>',
        '',
      ].join('\n'),
    );
  });

  it('escapes XML-special characters in URLs', () => {
    expect(buildSitemapXml('https://www.example.dev', ['/a?x=1&y=<2>'])).toContain(
      'https://www.example.dev/a?x=1&amp;y=&lt;2&gt;',
    );
  });

  it('rejects an origin with a path', () => {
    expect(() => buildSitemapXml('https://www.example.dev/bitterwater', ['/'])).toThrow(
      'without a path',
    );
  });
});

describe('appendSitemapLine', () => {
  const robots = '# allow crawling everything by default\nUser-agent: *\nDisallow:\n';
  const line = 'Sitemap: https://www.example.dev/sitemap.xml';

  it('appends the declaration once', () => {
    const once = appendSitemapLine(robots, 'https://www.example.dev/sitemap.xml');
    expect(once).toBe(`${robots}\n${line}\n`);
    expect(appendSitemapLine(once, 'https://www.example.dev/sitemap.xml')).toBe(once);
  });

  it('strips the declaration back to the original content', () => {
    const withLine = appendSitemapLine(robots, 'https://www.example.dev/sitemap.xml');
    expect(stripSitemapLines(withLine)).toBe(robots);
    expect(stripSitemapLines(robots)).toBe(robots);
  });
});
