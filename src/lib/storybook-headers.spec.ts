import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

// Lives under src/ because the unit glob only includes src/**; the files
// under test are the production Storybook headers and robots file.
const readStorybookProductionFile = (name: string): string =>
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
  const headers = headerSections(readStorybookProductionFile('_headers'));

  it('serves entry documents with revalidation, not immutability', () => {
    expect(headers.get('/*')).toContain('Cache-Control: no-cache');
  });

  it('keeps hashed assets immutable for a year', () => {
    expect(headers.get('/assets/*')).toContain(
      'Cache-Control: public, max-age=31536000, immutable',
    );
  });

  it('serves unhashed font files with stale-while-revalidate', () => {
    for (const section of ['/*.woff2', '/fonts/*']) {
      expect(headers.get(section)).toContain(
        'Cache-Control: public, max-age=2592000, stale-while-revalidate=604800',
      );
    }
  });

  it('detaches long-lived cache rules from the catch-all', () => {
    // Without the "!" detach line the catch-all no-cache joins these
    // values instead of being replaced by them.
    for (const section of ['/assets/*', '/*.woff2', '/fonts/*']) {
      expect(headers.get(section)).toContain('! Cache-Control');
    }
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
    const directives = readStorybookProductionFile('_headers')
      .split('\n')
      .filter((line) => !line.trim().startsWith('#'))
      .join('\n');
    expect(directives).not.toContain('Strict-Transport-Security');
  });

  it('ships a disallow-all robots file', () => {
    expect(readStorybookProductionFile('robots.txt')).toContain('Disallow: /');
  });
});
