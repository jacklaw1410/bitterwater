<script lang="ts">
  import Tape from '#lib/components/app/paper/Tape.svelte';

  import PiEstimation from './components/PiEstimation.svelte';
  import Controls from './components/Controls.svelte';
  import Statistics from './components/Statistics.svelte';
  import { state, initialize } from './state.svelte';

  initialize();
</script>

<svelte:head>
  <title>Bitter Water - π Estimation</title>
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

  @media (min-width: 600px) and (max-width: 879px) {
    .experiment-sheet > :global(.controls) {
      justify-self: center;
    }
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
