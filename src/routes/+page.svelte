<script lang="ts">
  import Arrow from '#lib/components/app/home/Arrow.svelte';
  import Stations from '#lib/components/app/home/Stations.svelte';
  import Stream from '#lib/components/app/home/Stream.svelte';
  import Button from '#lib/components/ui/button/Button.svelte';
  import Typography from '#lib/components/ui/typography/Typography.svelte';

  import type { PageProps } from './$types';

  let { data }: PageProps = $props();

  const features = $derived(data.features);
</script>

<svelte:head>
  <title>Bitter Water - Home</title>
</svelte:head>

<div class="home">
  <div class="stream-column">
    <Stream />

    <section class="hero" aria-labelledby="hero-title">
      <div class="hero-copy">
        <Typography variant="h1" id="hero-title">
          Welcome to my <span class="marker">digital garden</span>
        </Typography>
        <Typography variant="lead" class="hero-lead">
          This is my playful corner of the web where I tinker, create, and make splashy things with
          code. Think of it as a visualization playground and creative coding lab rolled into one.
        </Typography>
      </div>

      <div class="hero-actions">
        <Button variant="primary" size="lg" href="#stations">
          Explore the Gallery
          <Arrow />
        </Button>
      </div>
    </section>

    <section class="downstream" id="stations" aria-labelledby="downstream-title">
      <h2 id="downstream-title" class="visually-hidden">Experiments downstream</h2>
      <Stations {features} />
    </section>
  </div>
</div>

<style>
  .home {
    padding-top: 0;
  }

  .stream-column {
    position: relative;
    max-width: 62rem;
    margin: 0 auto;
    padding: var(--space-5) 0 var(--space-12);
    --stream-clearance: 2.8rem;
    --stream-mobile-width: var(--space-12);
    /* Offset the stream's own transparent edge so the visible wash balances the copy gutter. */
    --stream-mobile-inset: calc(-1 * var(--space-2));
    --stream-mobile-gutter: calc(var(--stream-mobile-width) + var(--stream-mobile-inset));
  }

  .hero {
    position: relative;
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    grid-template-areas: 'copy actions';
    column-gap: var(--space-8);
    align-items: start;
    padding: 0 0 var(--space-12);
  }

  .hero-copy {
    grid-area: copy;
    position: relative;
    z-index: 1;
    max-width: 40rem;
  }

  .hero-copy :global(.ui-typography--h1) {
    margin-top: 0;
    max-width: 15ch;
  }

  :global(.hero-lead) {
    max-width: calc(100% - var(--stream-clearance) - var(--space-4));
    margin-top: var(--space-5);
  }

  .hero-actions {
    grid-area: actions;
    position: relative;
    z-index: 1;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-self: end;
    gap: var(--space-4) var(--space-6);
    margin-top: var(--space-4);
  }

  .downstream {
    position: relative;
    padding: 0 0 var(--space-12);
    scroll-margin-top: var(--space-6);
  }

  .visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  @media (max-width: 900px) {
    .stream-column {
      padding-bottom: var(--space-10);
    }

    .hero {
      grid-template-columns: minmax(0, 1fr);
      grid-template-areas:
        'copy'
        'actions';
      gap: var(--space-4);
      padding-right: var(--stream-mobile-gutter);
      padding-bottom: var(--space-10);
    }

    :global(.hero-lead) {
      max-width: 42ch;
    }

    .hero-actions {
      justify-self: start;
      margin-top: 0;
    }

    .downstream {
      padding-bottom: var(--space-10);
    }
  }

  @media (max-width: 560px) {
    .hero {
      padding-top: var(--space-2);
    }

    .hero-actions {
      align-items: flex-start;
    }

    .hero-actions :global(.ui-button--lg) {
      padding-inline: var(--space-4);
      font-size: var(--text-base);
    }
  }

  @media (max-width: 360px) {
    .hero-actions :global(.ui-button--lg) {
      gap: var(--space-1);
      padding-inline: var(--space-2);
    }
  }
</style>
