import { describe, expect, it } from 'vitest';

import {
  absoluteUrl,
  canonicalUrl,
  jsonLdScript,
  normalizeOrigin,
  resolveSiteConfig,
  rootRelativeAssetUrl,
} from './site';

describe('resolveSiteConfig', () => {
  it('defaults to the root with no origin', () => {
    expect(resolveSiteConfig({})).toEqual({
      base: '',
      origin: undefined,
      version: 'unknown',
    });
  });

  it('resolves an explicit root base and origin', () => {
    expect(
      resolveSiteConfig({
        BASE_PATH: '/',
        SITE_ORIGIN: 'https://example.com/',
      }),
    ).toEqual({
      base: '',
      origin: 'https://example.com',
      version: 'unknown',
    });
  });

  it('normalizes a BASE_PATH override to one leading slash and no trailing slash', () => {
    expect(resolveSiteConfig({ BASE_PATH: '/pr-999/' }).base).toBe('/pr-999');
    expect(resolveSiteConfig({ BASE_PATH: 'pr-1//' }).base).toBe('/pr-1');
    expect(resolveSiteConfig({ BASE_PATH: '  /pr-1  ' }).base).toBe('/pr-1');
    expect(resolveSiteConfig({ BASE_PATH: '//pr-1' }).base).toBe('/pr-1');
    expect(resolveSiteConfig({ BASE_PATH: '/' }).base).toBe('');
    expect(resolveSiteConfig({ BASE_PATH: '///' }).base).toBe('');
    expect(resolveSiteConfig({ BASE_PATH: '' }).base).toBe('');
    expect(resolveSiteConfig({ BASE_PATH: '   ' }).base).toBe('');
  });

  it('prefers BUILD_SHA over GITHUB_SHA and git HEAD for version', () => {
    expect(
      resolveSiteConfig(
        { BUILD_SHA: 'build-sha', GITHUB_SHA: 'github-sha' },
        { sha: 'git-sha', dirty: false },
      ).version,
    ).toBe('build-sha');
  });

  it('falls back to GITHUB_SHA, then git HEAD, for version', () => {
    expect(resolveSiteConfig({ GITHUB_SHA: 'github-sha' }, { sha: 'git-sha' }).version).toBe(
      'github-sha',
    );
    expect(resolveSiteConfig({}, { sha: 'git-sha' }).version).toBe('git-sha');
  });

  it('trims version values and treats empty overrides as absent', () => {
    expect(resolveSiteConfig({ BUILD_SHA: '  ', GITHUB_SHA: ' github-sha ' }).version).toBe(
      'github-sha',
    );
    expect(resolveSiteConfig({ BUILD_SHA: ' build-sha ' }).version).toBe('build-sha');
  });

  it('appends -dirty to version when the build tree is uncommitted', () => {
    expect(resolveSiteConfig({}, { sha: 'git-sha', dirty: true }).version).toBe('git-sha-dirty');
    expect(resolveSiteConfig({ BUILD_SHA: 'build-sha' }, { dirty: true }).version).toBe(
      'build-sha-dirty',
    );
    expect(resolveSiteConfig({ BUILD_SHA: 'build-sha' }, { dirty: false }).version).toBe(
      'build-sha',
    );
  });

  it('falls back to unknown version when no SHA source is available', () => {
    expect(resolveSiteConfig({}).version).toBe('unknown');
    expect(resolveSiteConfig({}, {}).version).toBe('unknown');
    expect(resolveSiteConfig({}, { sha: '  ' }).version).toBe('unknown');
  });

  it('rejects an origin with a path component', () => {
    expect(() => resolveSiteConfig({ SITE_ORIGIN: 'https://example.com/pr-1' })).toThrow(
      'SITE_ORIGIN must be an origin without a path: https://example.com/pr-1',
    );
  });
});

describe('normalizeOrigin', () => {
  it('trims and removes trailing slashes', () => {
    expect(normalizeOrigin(' https://example.com/ ')).toBe('https://example.com');
    expect(normalizeOrigin('https://example.com///')).toBe('https://example.com');
  });

  it('treats empty and unset origins as absent', () => {
    expect(normalizeOrigin(undefined)).toBeUndefined();
    expect(normalizeOrigin('')).toBeUndefined();
    expect(normalizeOrigin('  /  ')).toBeUndefined();
  });

  it('rejects origins with a path, query, or fragment', () => {
    expect(() => normalizeOrigin('https://example.com/pr-1')).toThrow(
      'SITE_ORIGIN must be an origin without a path: https://example.com/pr-1',
    );
    expect(() => normalizeOrigin('https://example.com/pr-1/')).toThrow(
      'SITE_ORIGIN must be an origin without a path: https://example.com/pr-1/',
    );
    expect(() => normalizeOrigin('https://example.com/?q=1')).toThrow();
    expect(() => normalizeOrigin('example.com')).toThrow(
      'SITE_ORIGIN must be a valid absolute origin: example.com',
    );
  });
});

describe('canonicalUrl', () => {
  it('keeps origin, base path, and route while dropping query and fragment', () => {
    expect(canonicalUrl(new URL('https://previews.example/pr-1/blog/hello-blog?utm=x#top'))).toBe(
      'https://previews.example/pr-1/blog/hello-blog',
    );
    expect(canonicalUrl(new URL('https://www.bitterwater.dev/blog'))).toBe(
      'https://www.bitterwater.dev/blog',
    );
  });
});

describe('absoluteUrl', () => {
  it('joins the origin and path, with or without a leading slash on the path', () => {
    expect(absoluteUrl('https://example.com', '/rss.xml')).toBe('https://example.com/rss.xml');
    expect(absoluteUrl('https://example.com/', 'rss.xml')).toBe('https://example.com/rss.xml');
    expect(absoluteUrl('https://previews.example', '/pr-1/rss.xml')).toBe(
      'https://previews.example/pr-1/rss.xml',
    );
  });

  it('returns the bare origin for an empty path', () => {
    expect(absoluteUrl('https://example.com', '')).toBe('https://example.com');
  });

  it('rejects an origin with a path component', () => {
    expect(() => absoluteUrl('https://example.com/pr-1', '/rss.xml')).toThrow(
      'SITE_ORIGIN must be an origin without a path: https://example.com/pr-1',
    );
  });
});

describe('rootRelativeAssetUrl', () => {
  it('resolves page-relative asset paths to root-relative URLs', () => {
    expect(
      rootRelativeAssetUrl('../favicon.ico', 'https://www.bitterwater.dev/gallery/pixelation'),
    ).toBe('/favicon.ico');
    expect(rootRelativeAssetUrl('./favicon.ico', 'https://www.bitterwater.dev/')).toBe(
      '/favicon.ico',
    );
  });

  it('keeps a deployment base path', () => {
    expect(
      rootRelativeAssetUrl(
        '../favicon-48x48.png',
        'https://previews.example/pr-1/gallery/pixelation',
      ),
    ).toBe('/pr-1/favicon-48x48.png');
  });

  it('accepts a URL page value', () => {
    expect(
      rootRelativeAssetUrl('/pr-1/favicon.ico', new URL('https://previews.example/pr-1/')),
    ).toBe('/pr-1/favicon.ico');
  });
});

describe('jsonLdScript', () => {
  const innerJson = (script: string): string => {
    const start = script.indexOf('>') + 1;
    return script.slice(start, script.lastIndexOf('</script>'));
  };

  it('wraps the serialized value in an ld+json script tag', () => {
    const script = jsonLdScript({ '@type': 'WebSite', name: 'Bitter Water' });

    expect(script.startsWith('<script type="application/ld+json">')).toBe(true);
    expect(script.endsWith('</script>')).toBe(true);
    expect(JSON.parse(innerJson(script))).toEqual({ '@type': 'WebSite', name: 'Bitter Water' });
  });

  it('escapes embedded < so a value cannot close the script element early', () => {
    const script = jsonLdScript({ headline: '</script><script>alert(1)</script>' });

    expect(script.match(/<\/script>/g)).toHaveLength(1);
    expect(JSON.parse(innerJson(script))).toEqual({
      headline: '</script><script>alert(1)</script>',
    });
  });
});
