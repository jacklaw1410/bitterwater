<script lang="ts">
  import Tape from '#lib/components/app/paper/Tape.svelte';

  import Notebook from './components/Notebook.svelte';
  import TiltControl from './components/TiltControl.svelte';
  import Transport from './components/Transport.svelte';
  import { DURATION, layoutPassage } from './writing';
  import { PASSAGE } from './passage';
  import { InkPlayer } from './player';

  const spread = layoutPassage(PASSAGE, { seed: 7 });
  /** Drawn letters per second at full playback speed. */
  const penRate =
    spread.pages.reduce(
      (total, page) => total + page.glyphs.filter((glyph) => glyph.strokes.length > 0).length,
      0,
    ) / DURATION;
  const player = new InkPlayer();
  /** Animation time when the left page is complete, used by the thumbnail generator. */
  const leftPageEnd =
    Math.max(
      ...spread.pages[0].glyphs.flatMap((glyph) => glyph.strokes.map((stroke) => stroke.end)),
    ) + 0.05;

  let time = $state(0);
  let tilt = $state(18);
</script>

<svelte:head>
  <title>Bitter Water - Copybook</title>
</svelte:head>

<h1>Copybook</h1>

<p>
  A short passage written across one and a half pages. Every stroke is projected onto the curved
  paper, so the hand follows the page instead of floating above it.
</p>

<div
  class="experiment-sheet"
  data-thumbnail-seek={leftPageEnd.toFixed(3)}
>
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
