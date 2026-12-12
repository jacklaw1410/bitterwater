<script lang="ts">
  import Tape from '#lib/components/app/paper/Tape.svelte';

  import PiEstimation from './components/PiEstimation.svelte';
  import Controls from './components/Controls.svelte';
  import Statistics from './components/Statistics.svelte';
  import { state, initialize } from './state.svelte';

  import type { PageProps } from './$types';

  let { data }: PageProps = $props();

  const canonical = $derived(data.canonical);
  const description = $derived(data.description);
  const ogImage = $derived(data.ogImage);

  initialize();
</script>

<svelte:head>
  <title>Bitter Water - π Estimation</title>
  {#if description}
    <meta name="description" content={description} />
  {/if}
  {#if canonical}
    <link rel="canonical" href={canonical} />
    <meta property="og:url" content={canonical} />
  {/if}
  <meta property="og:type" content="website" />
  <meta property="og:title" content="Bitter Water - π Estimation" />
  {#if description}
    <meta property="og:description" content={description} />
    <meta name="twitter:description" content={description} />
  {/if}
  {#if ogImage}
    <meta property="og:image" content={ogImage} />
    <meta name="twitter:image" content={ogImage} />
  {/if}
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="Bitter Water - π Estimation" />
</svelte:head>

<h1>π Estimation</h1>
<p class="intro">
  This is an interactive visualization for estimating the value of <i>π</i>. The estimation is
  performed by throwing darts at a target and counting the proportion of darts that land inside a
  circle. The more darts thrown, the better the estimation of <i>π</i>.
</p>

<div class="experiment-sheet">
  <Tape side="left" />
  <Tape side="right" rotate={2.5} />
  <Controls />
  <div class="stage">
    <Statistics totalDarts={state.totalDarts} dartsInsideCircle={state.dartsInsideCircle} />
    <PiEstimation darts={state.darts} />
  </div>
</div>

<style>
  .intro {
    max-width: 68ch;
  }

  .experiment-sheet {
    display: grid;
    gap: var(--space-5);
    padding-top: calc(var(--space-5) + var(--space-4));
  }

  .stage {
    display: grid;
    grid-template-areas:
      'canvas'
      'stats';
    gap: var(--space-6);
    align-items: center;
  }

  .stage :global(.statistics) {
    grid-area: stats;
  }

  .stage :global(canvas) {
    grid-area: canvas;
    justify-self: center;
  }

  @media (min-width: 880px) {
    .experiment-sheet {
      gap: var(--space-6);
    }

    .stage {
      grid-template-areas: 'canvas stats';
      grid-template-columns: minmax(0, 500px) minmax(0, 1fr);
      gap: clamp(var(--space-8), 5vw, var(--space-16));
    }
  }
</style>
