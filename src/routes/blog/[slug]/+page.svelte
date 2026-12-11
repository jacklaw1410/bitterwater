<script lang="ts">
  import { resolve } from '$app/paths';

  import { formatPostDate } from '#lib/blog.ts';

  import type { PageProps } from './$types';

  let { data }: PageProps = $props();

  const post = $derived(data.post);
  const canonical = $derived(data.canonical);
  const Post = $derived(data.component);

  const jsonLd = $derived(
    `<script type="application/ld+json">${JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: post.metadata.title,
      description: post.metadata.description,
      datePublished: post.metadata.date,
      ...(post.metadata.updated ? { dateModified: post.metadata.updated } : {}),
      ...(canonical ? { url: canonical } : {}),
      author: { '@type': 'Person', name: 'Bitter Water' },
    }).replaceAll('<', '\\u003c')}</${'script'}>`,
  );
</script>

<svelte:head>
  <title>Bitter Water - {post.metadata.title}</title>
  <meta name="description" content={post.metadata.description} />
  {#if canonical}
    <link rel="canonical" href={canonical} />
    <meta property="og:url" content={canonical} />
  {/if}
  <meta property="og:type" content="article" />
  <meta property="og:title" content={post.metadata.title} />
  <meta property="og:description" content={post.metadata.description} />
  <meta property="article:published_time" content={post.metadata.date} />
  {#if post.metadata.updated}
    <meta property="article:modified_time" content={post.metadata.updated} />
  {/if}
  {@html jsonLd}
</svelte:head>

<article>
  <header class="post-header">
    <p class="back"><a href={resolve('/blog')}>← Blog</a></p>
    <h1>{post.metadata.title}</h1>
    <p class="meta">
      <time datetime={post.metadata.date}>{formatPostDate(post.metadata.date)}</time>
      {#if post.metadata.updated && post.metadata.updated !== post.metadata.date}
        <span>· updated <time datetime={post.metadata.updated}>{formatPostDate(post.metadata.updated)}</time></span>
      {/if}
      {#if post.metadata.tags.length > 0}
        <span class="tags" aria-label="Tags">
          {#each post.metadata.tags as tag (tag)}
            <span class="tag">{tag}</span>
          {/each}
        </span>
      {/if}
    </p>
  </header>

  <div class="prose">
    <Post />
  </div>
</article>

<style>
  .post-header {
    margin-bottom: var(--space-8);
  }

  .back {
    margin: var(--space-0) 0 var(--space-4);
  }

  .back a {
    color: var(--link-color);
    font-family: var(--font-mono);
    font-size: var(--text-sm);
    text-decoration: none;
  }

  .back a:hover,
  .back a:focus-visible {
    text-decoration: underline;
    text-underline-offset: var(--space-1);
  }

  .post-header h1 {
    margin: var(--space-0);
  }

  .meta {
    align-items: center;
    color: var(--text-secondary);
    display: flex;
    flex-wrap: wrap;
    font-family: var(--font-mono);
    font-size: var(--text-sm);
    gap: var(--space-3);
    margin: var(--space-2) 0 var(--space-0);
  }

  .tags {
    display: inline-flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }

  .tag {
    background: var(--surface-raised);
    border-radius: var(--radius-full);
    padding: var(--space-0) var(--space-2);
  }

  .prose {
    color: var(--text-primary);
    line-height: var(--line-height-relaxed);
    max-width: 68ch;
  }

  .prose :global(h2) {
    font-size: var(--text-3xl);
    line-height: var(--line-height-tight);
    margin: var(--space-10) 0 var(--space-4);
  }

  .prose :global(h3) {
    font-size: var(--text-xl);
    line-height: var(--line-height-snug);
    margin: var(--space-8) 0 var(--space-3);
  }

  .prose :global(p) {
    margin: var(--space-0) 0 var(--space-4);
  }

  .prose :global(a) {
    color: var(--link-color);
    text-underline-offset: var(--space-1);
  }

  .prose :global(ul),
  .prose :global(ol) {
    margin: var(--space-0) 0 var(--space-4);
    padding-left: var(--space-6);
  }

  .prose :global(li + li) {
    margin-top: var(--space-1);
  }

  .prose :global(blockquote) {
    border-left: var(--stroke-bold) solid var(--marker);
    color: var(--text-secondary);
    font-style: italic;
    margin: var(--space-6) 0;
    padding-left: var(--space-4);
  }

  .prose :global(code) {
    font-family: var(--font-mono);
    font-size: var(--text-sm);
  }

  .prose :global(pre) {
    background: var(--surface-raised);
    border-radius: var(--radius-md);
    font-family: var(--font-mono);
    font-size: var(--text-sm);
    line-height: var(--line-height-normal);
    margin: var(--space-6) 0;
    overflow-x: auto;
    padding: var(--space-4);
  }

  .prose :global(pre code) {
    background: none;
    padding: var(--space-0);
  }

  /* mdsvex (twinkleplop) token classes; colors reuse the brand palette tokens. */
  .prose :global(.tok.keyword),
  .prose :global(.tok.operator) {
    color: var(--brand-700);
  }

  .prose :global(.tok.string),
  .prose :global(.tok.constant) {
    color: var(--brand-600);
  }

  .prose :global(.tok.type),
  .prose :global(.tok.identifier) {
    color: var(--text-primary);
  }

  .prose :global(.tok.comment) {
    color: var(--text-secondary);
    font-style: italic;
  }

  .prose :global(.tok.number),
  .prose :global(.tok.function) {
    color: var(--error-600);
  }

  .prose :global(img) {
    border-radius: var(--radius-md);
    height: auto;
    max-width: 100%;
  }
</style>
