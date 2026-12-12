import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

const readProductionFile = (name: string): string =>
  readFileSync(new URL(`../../.storybook/production/${name}`, import.meta.url), 'utf8');

const headerSections = (content: string): Map<string, string> => {
  const sections = new Map<string, string>();
  let current: string | undefined;
  for (const line of content.split('\n')) {
    if (line.startsWith('/') || line === '/*') {
      current = line.trim();
      sections.set(current, '');
    } else if (current && line.startsWith('  ')) {
      sections.set(current, `${sections.get(current)}\n${line.trim()}`);
    }
  }
  return sections;
};

describe('production Storybook response headers', () => {
  const headers = headerSections(readProductionFile('_headers'));

  it('serves entry documents with revalidation, not immutability', () => {
    expect(headers.get('/*')).toContain('Cache-Control: no-cache');
  });

  it('keeps hashed assets immutable for a year', () => {
    expect(headers.get('/assets/*')).toContain(
      'Cache-Control: public, max-age=31536000, immutable',
    );
  });

  it('serves unhashed font files with stale-while-revalidate', () => {
    expect(headers.get('/*.woff2')).toContain(
      'Cache-Control: public, max-age=2592000, stale-while-revalidate=604800',
    );
  });

  it('keeps the gated build out of indexes and model training', () => {
    const root = headers.get('/*') ?? '';
    expect(root).toContain('X-Robots-Tag: noindex, nofollow');
    expect(root).toContain('Content-Signal: ai-train=no, search=no, ai-input=no');
  });

  it('allows the manager to frame its own preview and to load webfonts', () => {
    const root = headers.get('/*') ?? '';
    expect(root).toContain("frame-ancestors 'self'");
    expect(root).not.toContain("frame-ancestors 'none'");
    expect(root).toContain('https://fonts.googleapis.com');
    expect(root).toContain('https://fonts.gstatic.com');
  });

  it('does not set HSTS (the zone setting owns it)', () => {
    const directives = readProductionFile('_headers')
      .split('\n')
      .filter((line) => !line.trim().startsWith('#'))
      .join('\n');
    expect(directives).not.toContain('Strict-Transport-Security');
  });

  it('ships a disallow-all robots file', () => {
    expect(readProductionFile('robots.txt')).toContain('Disallow: /');
  });
});
