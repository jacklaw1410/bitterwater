<script lang="ts">
  import Tape from '#lib/components/app/paper/Tape.svelte';

  import Notebook from './components/Notebook.svelte';
  import TiltControl from './components/TiltControl.svelte';
  import Transport from './components/Transport.svelte';
  import { DURATION, layoutPassage } from './writing';
  import { PASSAGE } from './passage';
  import { InkPlayer } from './player';

  import type { PageProps } from './$types';

  let { data }: PageProps = $props();

  const canonical = $derived(data.canonical);
  const description = $derived(data.description);
  const ogImage = $derived(data.ogImage);

  const spread = layoutPassage(PASSAGE, { seed: 7 });
  /** Drawn letters per second at full playback speed. */
  const penRate =
    spread.pages.reduce(
      (total, page) => total + page.glyphs.filter((glyph) => glyph.strokes.length > 0).length,
      0,
    ) / DURATION;
  const player = new InkPlayer();

  let time = $state(0);
  let tilt = $state(18);
</script>

<svelte:head>
  <title>Bitter Water - Copybook</title>
  {#if description}
    <meta name="description" content={description} />
  {/if}
  {#if canonical}
    <link rel="canonical" href={canonical} />
    <meta property="og:url" content={canonical} />
  {/if}
  <meta property="og:type" content="website" />
  <meta property="og:title" content="Bitter Water - Copybook" />
  {#if description}
    <meta property="og:description" content={description} />
    <meta name="twitter:description" content={description} />
  {/if}
  {#if ogImage}
    <meta property="og:image" content={ogImage} />
    <meta name="twitter:image" content={ogImage} />
  {/if}
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="Bitter Water - Copybook" />
</svelte:head>

<h1>Copybook</h1>

<p>
  A short passage written across one and a half pages. Every stroke is projected onto the curved
  paper, so the hand follows the page instead of floating above it.
</p>

<div class="experiment-sheet">
  <Tape side="left" />
  <Tape side="right" rotate={2.5} />

  <Notebook pages={spread.pages} {player} {time} {tilt} />

  <div class="controls">
    <Transport bind:time duration={DURATION} rate={penRate} />
    <TiltControl bind:value={tilt} />
  </div>
</div>

<p class="visually-hidden">{PASSAGE.join(' ')}</p>

<style>
  .controls {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: var(--space-3) var(--space-4);
    padding: var(--space-3) var(--space-4) 0;
    border-top: 1px solid color-mix(in srgb, var(--border-default) 24%, transparent);
  }
</style>
