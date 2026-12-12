import { describe, expect, it } from 'vitest';

import type { Post } from './blog-posts.ts';
import {
  buildFrontmatter,
  containsInteractiveMedia,
  extractPage,
  htmlToMarkdown,
  interactiveNotice,
  pageToMarkdown,
  postToMarkdown,
  splitSvx,
  svxBodyToMarkdown,
} from './markdown.ts';

const PAGE_HTML = `<!doctype html>
<html>
  <head>
    <title>Pixelation · Bitter Water</title>
    <meta name="description" content="Turn images into pixel art." />
  </head>
  <body>
    <header><nav>Site nav</nav></header>
    <main>
      <h1>Pixelation</h1>
      <p>Upload an image.</p>
      <canvas width="10" height="10"></canvas>
      <button>assistant irrelevant control label</button>
      <script>console.log('noise')</script>
    </main>
    <footer>Footer noise</footer>
  </body>
</html>`;

describe('extractPage', () => {
  it('reads title and description and isolates main content from page chrome', () => {
    const page = extractPage(PAGE_HTML);

    expect(page.title).toBe('Pixelation · Bitter Water');
    expect(page.description).toBe('Turn images into pixel art.');
    expect(page.interactive).toBe(true);
    expect(page.bodyHtml).toContain('<h1>Pixelation</h1>');
    expect(page.bodyHtml).toContain('<p>Upload an image.</p>');
    expect(page.bodyHtml).not.toContain('Site nav');
    expect(page.bodyHtml).not.toContain('Footer noise');
    expect(page.bodyHtml).not.toContain('console.log');
    expect(page.bodyHtml).not.toContain('assistant irrelevant control label');
  });

  it('falls back to article when main is absent and reports no interactive media', () => {
    const page = extractPage('<html><body><article><p>Text only.</p></article></body></html>');

    expect(page.title).toBeUndefined();
    expect(page.interactive).toBe(false);
    expect(page.bodyHtml).toContain('<p>Text only.</p>');
  });
});

describe('htmlToMarkdown', () => {
  it('converts headings, paragraphs, and links with collapsed blank lines', () => {
    expect(htmlToMarkdown('<h1>Hi</h1>\n\n\n<p>See <a href="/x">there</a>.</p>')).toBe(
      '# Hi\n\nSee [there](/x).',
    );
  });
});

describe('buildFrontmatter', () => {
  it('emits only present fields with safely quoted scalars', () => {
    expect(
      buildFrontmatter({ title: 'Notes: on {braces}', date: '2026-01-02', tags: ['a', 'b'] }),
    ).toBe('---\ntitle: "Notes: on {braces}"\ndate: "2026-01-02"\ntags: ["a","b"]\n---');
  });

  it('omits empty tags and absent fields', () => {
    expect(buildFrontmatter({ title: 'Only title', tags: [] })).toBe(
      '---\ntitle: "Only title"\n---',
    );
  });
});

describe('pageToMarkdown', () => {
  it('composes frontmatter, converted body, and the interactive notice', () => {
    const markdown = pageToMarkdown(PAGE_HTML, '/gallery/pixelation');

    expect(markdown).toContain('title: "Pixelation · Bitter Water"');
    expect(markdown).toContain('# Pixelation');
    expect(markdown).toContain('Upload an image.');
    expect(markdown).toContain(interactiveNotice('/gallery/pixelation'));
  });

  it('omits the notice for text-only pages', () => {
    const markdown = pageToMarkdown('<html><body><main><p>Plain.</p></main></body></html>', '/x');

    expect(markdown).not.toContain('Interactive page');
    expect(markdown.endsWith('\n')).toBe(true);
  });

  it('emits a frontmatter-only twin when the page has no content to render', () => {
    expect(pageToMarkdown('<html><body><main></main></body></html>', '/empty')).toBe('---\n---\n');
  });

  it('preserves article header blocks inside the extracted content', () => {
    const page = extractPage(
      '<html><body><main><article><header><h1>Post title</h1></header><p>Body.</p></article></main></body></html>',
    );

    expect(page.bodyHtml).toContain('<h1>Post title</h1>');
  });
});

const POST: Post = {
  slug: 'hello',
  href: '/blog/hello' as Post['href'],
  metadata: {
    title: 'Hello',
    description: 'First post.',
    date: '2026-01-02',
    tags: ['notes'],
  },
};

describe('postToMarkdown', () => {
  it('puts full post metadata in frontmatter ahead of the body', () => {
    expect(postToMarkdown(POST, '# Hello\n\nBody text.')).toBe(
      '---\ntitle: "Hello"\ndescription: "First post."\ndate: "2026-01-02"\ntags: ["notes"]\n---\n\n# Hello\n\nBody text.\n',
    );
  });
});

describe('splitSvx', () => {
  it('splits leading frontmatter from the body', () => {
    expect(splitSvx('---\ntitle: Hello\n---\n# Body\n')).toEqual({
      frontmatterText: 'title: Hello',
      body: '# Body\n',
    });
  });

  it('returns undefined without a leading frontmatter fence', () => {
    expect(splitSvx('# No frontmatter\n')).toBeUndefined();
  });
});

describe('svxBodyToMarkdown', () => {
  it('strips script and style blocks, keeping author Markdown verbatim', () => {
    const body = `<script>import Thing from './Thing.svelte';</script>

# Heading

Some *text* with a [link](/blog/other).

\`\`\`ts
const config = { theme: 'dark' };
\`\`\``;

    expect(svxBodyToMarkdown(body)).toBe(
      `# Heading\n\nSome *text* with a [link](/blog/other).\n\n\`\`\`ts\nconst config = { theme: 'dark' };\n\`\`\``,
    );
  });

  it('rejects bodies using Svelte components, blocks, or expressions', () => {
    expect(svxBodyToMarkdown('Text <Callout>inner</Callout> more')).toBeUndefined();
    expect(svxBodyToMarkdown('{#if open}Shown{/if}')).toBeUndefined();
    expect(svxBodyToMarkdown('Count: {count}')).toBeUndefined();
    expect(svxBodyToMarkdown('Computed: {format(readings[0])}')).toBeUndefined();
  });
});

describe('containsInteractiveMedia', () => {
  it('detects canvas and video elements in Markdown text', () => {
    expect(containsInteractiveMedia('Demo: <canvas width="10"></canvas>')).toBe(true);
    expect(containsInteractiveMedia('<video src="/x.mp4"></video>')).toBe(true);
    expect(containsInteractiveMedia('![Still](/x.jpg) and prose about canvases.')).toBe(false);
  });
});
