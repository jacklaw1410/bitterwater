<script lang="ts">
  import type { LayoutProps } from './$types';

  let { children, data }: LayoutProps = $props();

  const title = $derived(data.title);
  const description = $derived(data.description);
  const canonical = $derived(data.canonical);
  const ogImage = $derived(data.ogImage);
</script>

<svelte:head>
  {#if title}
    <title>{title}</title>
    <meta property="og:title" content={title} />
    <meta name="twitter:title" content={title} />
    <meta property="og:type" content="website" />
    <meta name="twitter:card" content="summary_large_image" />
  {/if}
  {#if description}
    <meta name="description" content={description} />
    <meta property="og:description" content={description} />
    <meta name="twitter:description" content={description} />
  {/if}
  {#if canonical}
    <link rel="canonical" href={canonical} />
    <meta property="og:url" content={canonical} />
  {/if}
  {#if ogImage}
    <meta property="og:image" content={ogImage} />
    <meta name="twitter:image" content={ogImage} />
  {/if}
</svelte:head>

<div class="gallery-page">
  {@render children()}
</div>

<style>
  /* One title marker, intro measure and sheet gutter on every experiment */
  .gallery-page :global(h1) {
    width: fit-content;
    max-width: 100%;
  }

  .gallery-page :global(h1)::after {
    width: 100%;
  }

  .gallery-page :global(h1) + :global(p),
  .gallery-page :global(h1) + :global(.ui-typography--body) {
    max-width: 56ch;
    text-wrap: pretty;
  }

  /* 24px clear, plus the tape overhang and its rotation */
  .gallery-page :global(.experiment-sheet) {
    margin-top: calc(var(--space-8) + var(--space-1) * 1.5);
  }

  @media (max-width: 640px) {
    .gallery-page :global(h1) {
      font-size: 2rem;
      margin-top: var(--space-4);
      margin-bottom: var(--space-2);
    }

    .gallery-page :global(.experiment-sheet) {
      margin-top: var(--space-5);
    }
  }
</style>
