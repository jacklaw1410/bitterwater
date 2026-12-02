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
  <section class="hero" aria-labelledby="hero-title">
    <div class="hero-copy">
      <Typography variant="h1" id="hero-title">
        Welcome to my <span class="marker">digital garden</span>
      </Typography>
      <Typography variant="lead" class="hero-lead">
        This is my playful corner of the web where I tinker, create, and make splashy things with
        code. Think of it as a visualization playground and creative coding lab rolled into one.
      </Typography>
      <div class="hero-actions">
        <Button variant="primary" size="lg" href="#stations">
          Explore the Gallery
          <Arrow />
        </Button>
      </div>
    </div>

    <div class="spring">
      <svg viewBox="0 0 520 420" aria-hidden="true">
        <defs>
          <pattern id="pond-hatch" width="9" height="9" patternUnits="userSpaceOnUse">
            <path d="M0 9L9 0" stroke="var(--action-primary-bg)" stroke-width="0.8" opacity="0.28" />
          </pattern>
        </defs>
        <ellipse
          cx="292"
          cy="244"
          rx="152"
          ry="62"
          fill="url(#pond-hatch)"
          opacity="0.55"
        />
        <ellipse
          cx="292"
          cy="244"
          rx="152"
          ry="62"
          fill="var(--wash)"
          stroke="var(--action-primary-bg)"
          stroke-width="3"
        />
        <ellipse
          cx="292"
          cy="238"
          rx="112"
          ry="40"
          fill="none"
          stroke="var(--action-primary-bg)"
          stroke-width="1.8"
          stroke-dasharray="5 9"
        />
        <ellipse
          cx="292"
          cy="232"
          rx="66"
          ry="21"
          fill="none"
          stroke="var(--action-primary-bg)"
          stroke-width="1.6"
          opacity="0.65"
        />
        <path
          d="M292 306c-18 24-8 44 10 52s28 24 16 44"
          fill="none"
          stroke="var(--action-primary-bg)"
          stroke-width="3"
          stroke-linecap="round"
        />
        <path
          d="M174 150c0-40 34-62 58-62M156 182c0-54 48-84 80-84"
          fill="none"
          stroke="var(--action-primary-bg)"
          stroke-width="2.6"
          stroke-linecap="round"
        />
        <path
          d="M128 320l22-14M142 346l28-8M112 292l14-18"
          fill="none"
          stroke="var(--border-default)"
          stroke-width="2.2"
          stroke-linecap="round"
        />
        <path
          d="M432 54c0 0-28 32-28 51a28 28 0 0 0 56 0c0-19-28-51-28-51Z"
          fill="var(--action-primary-bg)"
          stroke="var(--border-strong)"
          stroke-width="3"
          stroke-linejoin="round"
        />
        <path
          d="M394 312c10-6 20-6 30 0M382 334c14-8 28-8 42 0"
          fill="none"
          stroke="var(--border-default)"
          stroke-width="2"
          stroke-linecap="round"
        />
      </svg>
    </div>
  </section>

  <section class="downstream" id="stations" aria-labelledby="downstream-title">
    <h2 id="downstream-title" class="visually-hidden">Experiments downstream</h2>
    <div class="stream-column">
      <Stream />
      <Stations {features} />
    </div>
  </section>

</div>

<style>
  .home {
    padding-top: 0;
  }

  .hero {
    position: relative;
    display: grid;
    grid-template-columns: minmax(0, 1.15fr) minmax(280px, 0.85fr);
    grid-template-areas: 'copy spring';
    gap: var(--space-4) var(--space-8);
    align-items: center;
    padding: var(--space-5) 0 var(--space-12);
  }

  .hero-copy {
    grid-area: copy;
    max-width: 40rem;
  }

  .hero-copy :global(.ui-typography--h1) {
    margin-top: 0;
    max-width: 15ch;
  }

  :global(.hero-lead) {
    max-width: 42ch;
    margin-top: var(--space-5);
  }

  .hero-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-4) var(--space-6);
    margin-top: var(--space-8);
  }

  .spring {
    grid-area: spring;
    align-self: end;
    position: relative;
    aspect-ratio: 52 / 42;
  }

  .spring svg {
    width: 100%;
    height: 100%;
    overflow: visible;
  }

  .downstream {
    position: relative;
    padding: var(--space-8) 0 var(--space-12);
  }

  .stream-column {
    position: relative;
    max-width: 62rem;
    margin: 0 auto;
    padding: var(--space-8) 0;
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
    .hero {
      grid-template-columns: minmax(0, 1fr);
      grid-template-areas:
        'copy'
        'spring';
      gap: var(--space-6);
    }

    .spring {
      max-width: 30rem;
      margin: 0 auto;
      width: 100%;
    }
  }

  @media (max-width: 560px) {
    .hero {
      padding-top: var(--space-4);
    }

    .hero-actions {
      align-items: flex-start;
    }
  }
</style>
