<script lang="ts">
  let { children } = $props();
</script>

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
