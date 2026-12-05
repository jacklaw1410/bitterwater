<script lang="ts">
  import type { Feature } from '#lib/features.ts';

  import Arrow from '#lib/components/app/home/Arrow.svelte';
  import Stations from '#lib/components/app/home/Stations.svelte';
  import Stream from '#lib/components/app/home/Stream.svelte';
  import Button from '#lib/components/ui/button/Button.svelte';
  import Typography from '#lib/components/ui/typography/Typography.svelte';

  import {
    defaultStreamConfig,
    revealDelayMs,
    streamStyle,
    type StreamConfig,
  } from '#lib/components/app/home/stream-config.ts';

  interface Props {
    features: Feature[];
    config?: StreamConfig;
    replayToken?: number;
  }

  let { features, config = defaultStreamConfig, replayToken = 0 }: Props = $props();

  let stage = $state<HTMLElement>();
  let lastReplay = 0;

  const actionDelay = $derived(`${revealDelayMs(config, 0.01) + config.stagger}ms`);

  const restartIntro = (root: HTMLElement) => {
    for (const animation of root.getAnimations({ subtree: true })) {
      animation.currentTime = 0;
      animation.play();
    }
  };

  $effect(() => {
    const token = replayToken;

    if (token === lastReplay) return;

    lastReplay = token;

    if (stage) restartIntro(stage);
  });
</script>

<div class="home">
  <div
    class="stream-column"
    bind:this={stage}
    style={streamStyle(config)}
    data-reveal-mode={config.reveal}
  >
    <Stream {config} />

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

      <div class="hero-actions" data-reveal style:--reveal-delay={actionDelay}>
        <Button variant="primary" size="lg" href="#stations">
          Explore the Gallery
          <Arrow />
        </Button>
      </div>
    </section>

    <section class="downstream" id="stations" aria-labelledby="downstream-title">
      <h2 id="downstream-title" class="visually-hidden">Experiments downstream</h2>
      <Stations {features} {config} />
    </section>
  </div>
</div>

<style>
  .home {
    padding-top: 0;
    container-type: inline-size;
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

  /* Each block is pressed into the sheet just after the crest passes its top edge. */
  @media (prefers-reduced-motion: no-preference) {
    .stream-column :global([data-reveal]) {
      animation-duration: 620ms;
      animation-timing-function: var(--ease-ink);
      animation-fill-mode: both;
      animation-delay: var(--reveal-delay, 0ms);
    }

    .stream-column[data-reveal-mode='lift'] :global([data-reveal]) {
      animation-name: stream-content-lift;
    }

    .stream-column[data-reveal-mode='wash'] :global([data-reveal]) {
      animation-name: stream-content-wash;
      animation-duration: 760ms;
    }

    .stream-column[data-reveal-mode='cut'] :global([data-reveal]) {
      animation-name: stream-content-cut;
      animation-duration: 520ms;
      animation-timing-function: var(--ease-in-out);
    }

    .stream-column[data-reveal-mode='fade'] :global([data-reveal]) {
      animation-name: stream-content-fade;
      animation-duration: 520ms;
    }

    .stream-column[data-reveal-mode='blur'] :global([data-reveal]) {
      animation-name: stream-content-blur;
      animation-duration: 680ms;
    }

    .stream-column[data-reveal-mode='wipe'] :global([data-reveal]) {
      animation-name: stream-content-wipe;
      animation-duration: 620ms;
      animation-timing-function: var(--ease-in-out);
    }

    @keyframes stream-content-lift {
      from {
        opacity: 0;
        translate: 0 var(--reveal-travel, 12px);
        filter: blur(var(--reveal-blur, 3px));
      }
    }

    @keyframes stream-content-wash {
      from {
        opacity: 0;
        scale: 0.985;
        filter: blur(var(--reveal-blur, 8px));
      }
    }

    @keyframes stream-content-cut {
      from {
        clip-path: inset(0 0 100% 0);
      }

      to {
        clip-path: inset(0 0 0 0);
      }
    }

    @keyframes stream-content-fade {
      from {
        opacity: 0;
      }
    }

    @keyframes stream-content-blur {
      from {
        opacity: 0;
        filter: blur(var(--reveal-blur, 12px));
      }
    }

    @keyframes stream-content-wipe {
      from {
        clip-path: inset(0 100% 0 0);
      }

      to {
        clip-path: inset(0 0 0 0);
      }
    }
  }

  @container (max-width: 900px) {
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

  @container (max-width: 560px) {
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

  @container (max-width: 360px) {
    .hero-actions :global(.ui-button--lg) {
      gap: var(--space-1);
      padding-inline: var(--space-2);
    }
  }
</style>
