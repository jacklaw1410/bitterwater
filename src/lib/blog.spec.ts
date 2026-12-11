import { describe, expect, it, vi } from 'vitest';

import { buildRssXml, canonicalUrl, collectPosts, formatPostDate } from './blog';

const postModule = (metadata: Record<string, unknown>) => ({ default: metadata });

const firstPost = postModule({
  title: 'Hello, Blog',
  description: 'A dummy first post.',
  date: '2026-12-11',
  tags: ['meta'],
});

describe('collectPosts', () => {
  it('sorts published posts newest first and derives hrefs from filenames', () => {
    const posts = collectPosts({
      '../content/blog/older.svx': postModule({
        title: 'Older',
        description: 'Earlier post.',
        date: '2026-01-01',
      }),
      '../content/blog/hello-blog.svx': firstPost,
    });

    expect(posts.map((post) => post.slug)).toEqual(['hello-blog', 'older']);
    expect(posts[0].href).toBe('/blog/hello-blog');
    expect(posts[0].metadata.tags).toEqual(['meta']);
    expect(posts[1].metadata.tags).toEqual([]);
  });

  it('excludes drafts without warning', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    const posts = collectPosts({
      '../content/blog/draft.svx': postModule({
        title: 'Draft',
        description: 'Not yet.',
        date: '2026-12-12',
        draft: true,
      }),
    });

    expect(posts).toEqual([]);
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it('skips documents with invalid metadata in one warning', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    const posts = collectPosts({
      '../content/blog/bad-date.svx': postModule({
        title: 'Bad Date',
        description: 'Broken.',
        date: '11 Dec 2026',
      }),
      '../content/blog/no-title.svx': postModule({ description: 'Broken.', date: '2026-12-11' }),
      '../content/blog/hello-blog.svx': firstPost,
    });

    expect(posts.map((post) => post.slug)).toEqual(['hello-blog']);
    expect(warn).toHaveBeenCalledWith(
      'Skipping blog posts with invalid metadata: bad-date, no-title',
    );
    warn.mockRestore();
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

describe('formatPostDate', () => {
  it('formats an ISO date in UTC', () => {
    expect(formatPostDate('2026-12-11')).toBe('Dec 11, 2026');
  });
});

describe('buildRssXml', () => {
  it('renders channel metadata and one item per post', () => {
    const posts = collectPosts({ '../content/blog/hello-blog.svx': firstPost });
    const xml = buildRssXml(posts, 'https://www.bitterwater.dev/');

    expect(xml).toContain('<link>https://www.bitterwater.dev</link>');
    expect(xml).toContain(
      '<atom:link href="https://www.bitterwater.dev/rss.xml" rel="self" type="application/rss+xml" />',
    );
    expect(xml).toContain('<title>Hello, Blog</title>');
    expect(xml).toContain('<link>https://www.bitterwater.dev/blog/hello-blog</link>');
    expect(xml).toContain('<category>meta</category>');
    expect(xml).toContain('<lastBuildDate>Fri, 11 Dec 2026 00:00:00 GMT</lastBuildDate>');
  });

  it('escapes feed text', () => {
    const posts = collectPosts({
      '../content/blog/escapes.svx': postModule({
        title: 'Fish & Chips <Deluxe>',
        description: 'Salt > pepper.',
        date: '2026-12-11',
      }),
    });

    const xml = buildRssXml(posts, 'https://www.bitterwater.dev');

    expect(xml).toContain('<title>Fish &amp; Chips &lt;Deluxe&gt;</title>');
    expect(xml).toContain('<description>Salt &gt; pepper.</description>');
  });
});
