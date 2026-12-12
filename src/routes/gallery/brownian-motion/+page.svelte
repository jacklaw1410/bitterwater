<script lang="ts">
  import Tape from '#lib/components/app/paper/Tape.svelte';

  import BrownianMotion from './components/BrownianMotion.svelte';
  import Controls from './components/Controls.svelte';
  import Statistics from './components/Statistics.svelte';
  import { state, initializeEffects, reset } from './state.svelte.js';

  import type { PageProps } from './$types';

  let { data }: PageProps = $props();

  const canonical = $derived(data.canonical);
  const description = $derived(data.description);
  const ogImage = $derived(data.ogImage);

  initializeEffects();
</script>

<svelte:head>
  <title>Bitter Water - Brownian Motion</title>
  {#if description}
    <meta name="description" content={description} />
  {/if}
  {#if canonical}
    <link rel="canonical" href={canonical} />
    <meta property="og:url" content={canonical} />
  {/if}
  <meta property="og:type" content="website" />
  <meta property="og:title" content="Bitter Water - Brownian Motion" />
  {#if description}
    <meta property="og:description" content={description} />
    <meta name="twitter:description" content={description} />
  {/if}
  {#if ogImage}
    <meta property="og:image" content={ogImage} />
    <meta name="twitter:image" content={ogImage} />
  {/if}
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="Bitter Water - Brownian Motion" />
</svelte:head>

<div class="experiment-page" role="region" aria-label="Brownian Motion">
  <h1>Brownian Motion Visualizer</h1>
  <p class="lede">
    Tiny random pushes set every particle drifting. Pause the motion, then tune the speed or
    particle count to see how a simple rule turns into a spreading cloud.
  </p>

  <div class="experiment-sheet" role="group" aria-label="Experiment">
    <Tape side="left" />
    <Tape side="right" rotate={2.5} />
    <div class="controls-slot">
      <Controls
        bind:particleCount={state.particleCount}
        bind:speed={state.speed}
        bind:playing={state.playing}
        bind:width={state.width}
        bind:height={state.height}
        onreset={reset}
      />
    </div>
    <div class="canvas-slot">
      <BrownianMotion
        particles={state.particles}
        width={state.width}
        height={state.height}
        showTrails={state.showTrails}
        particleSize={state.particleSize}
        particleColor={state.particleColor}
      />
    </div>
    <div class="stats-slot">
      <Statistics particles={state.particles} />
    </div>
  </div>
</div>

<style>
  .experiment-page {
    width: 100%;
    max-width: 50rem;
    margin-inline: auto;
  }

  .lede {
    max-width: 68ch;
  }

  .experiment-sheet {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-4);
  }

  @media (max-width: 600px) {
    .canvas-slot {
      order: -1;
    }
  }
</style>
