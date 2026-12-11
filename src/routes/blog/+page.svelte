<script lang="ts">
  import { resolve } from '$app/paths';

  import { formatPostDate } from '#lib/blog.ts';

  import type { PageProps } from './$types';

  let { data }: PageProps = $props();

  const posts = $derived(data.posts);
  const canonical = $derived(data.canonical);
</script>

<svelte:head>
  <title>Bitter Water - Blog</title>
  <meta
    name="description"
    content="Notes on experiments in this digital garden: the gallery work, and how it got made."
  />
  {#if canonical}
    <link rel="canonical" href={canonical} />
    <meta property="og:url" content={canonical} />
  {/if}
  <meta property="og:type" content="website" />
  <meta property="og:title" content="Bitter Water - Blog" />
  <meta
    property="og:description"
    content="Notes on experiments in this digital garden: the gallery work, and how it got made."
  />
  <link
    rel="alternate"
    type="application/rss+xml"
    title="Bitter Water"
    href={resolve('/rss.xml')}
  />
</svelte:head>

<h1>Blog</h1>
<p class="intro">Notes on the experiments in this garden, and how they got made.</p>

{#if posts.length === 0}
  <p class="empty">Nothing published yet.</p>
{:else}
  <ul class="posts">
    {#each posts as post (post.slug)}
      <li class="post">
        <a class="post-card" href={resolve('/blog/[slug]', { slug: post.slug })}>
          <h2>{post.metadata.title}</h2>
          <p class="meta">
            <time datetime={post.metadata.date}>{formatPostDate(post.metadata.date)}</time>
            {#if post.metadata.tags.length > 0}
              <span class="tags" aria-label="Tags">
                {#each post.metadata.tags as tag (tag)}
                  <span class="tag">{tag}</span>
                {/each}
              </span>
            {/if}
          </p>
          <p class="description">{post.metadata.description}</p>
        </a>
      </li>
    {/each}
  </ul>
{/if}

<style>
  .intro {
    color: var(--text-secondary);
    max-width: 68ch;
  }

  .empty {
    color: var(--text-secondary);
  }

  .posts {
    display: flex;
    flex-direction: column;
    gap: var(--space-8);
    list-style: none;
    margin: var(--space-8) 0 0;
    padding: 0;
  }

  .post-card {
    border-radius: var(--radius-lg);
    color: var(--text-primary);
    display: block;
    margin-inline: var(--space-0);
    padding: var(--space-4) var(--space-0);
    text-decoration: none;
    transition:
      background-color var(--duration-fast) var(--ease-in-out),
      margin var(--duration-fast) var(--ease-in-out),
      padding var(--duration-fast) var(--ease-in-out),
      transform var(--duration-fast) var(--ease-out-bounce);
  }

  /* Gutter appears inside the hover background; the negative margin keeps text aligned. */
  .post-card:hover,
  .post-card:focus-visible,
  .post-card:active {
    margin-inline: calc(var(--space-4) * -1);
    padding-inline: var(--space-4);
  }

  .post-card:hover {
    background: var(--surface-raised);
  }

  .post-card:focus-visible {
    background: var(--surface-raised);
    outline: var(--stroke-bold) solid var(--border-focus);
    outline-offset: var(--space-1);
  }

  .post-card:active {
    transform: scale(0.98);
  }

  @media (max-width: 768px) {
    .post-card:hover,
    .post-card:focus-visible,
    .post-card:active {
      margin-inline: calc(var(--space-2) * -1);
      padding-inline: var(--space-2);
    }
  }

  .post h2 {
    font-size: var(--text-2xl);
    margin: var(--space-0);
  }

  .post-card:hover h2,
  .post-card:focus-visible h2 {
    color: var(--link-color);
    text-decoration: underline;
    text-decoration-thickness: var(--stroke-bold);
    text-underline-offset: var(--space-1);
  }

  .meta {
    align-items: center;
    color: var(--text-secondary);
    display: flex;
    flex-wrap: wrap;
    font-family: var(--font-mono);
    font-size: var(--text-sm);
    gap: var(--space-3);
    margin: var(--space-2) 0 var(--space-1);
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

  .description {
    margin: var(--space-0);
    max-width: 68ch;
  }
</style>
