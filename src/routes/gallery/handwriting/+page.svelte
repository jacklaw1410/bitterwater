<script lang="ts">
  import Button from '#lib/components/ui/button/Button.svelte';
  import Tape from '#lib/components/app/paper/Tape.svelte';
  import {
    baselineLeftAt,
    layoutHandwriting,
    PAGE_HEIGHT,
    PAGE_WIDTH,
    rulePath,
  } from './glyphs';

  const LINES = ['the quick brown fox', 'jumps over the lazy dog', 'ink remembers the fold.'];
  const RULE_TOPS = Array.from({ length: 7 }, (_, index) => 226 + index * 74);

  const writing = layoutHandwriting(LINES, {
    originX: 92,
    firstBaseline: 300,
    lineHeight: 74,
    seed: 7,
  });

  const rules = RULE_TOPS.map((top) => rulePath(top));
  const leftRules = RULE_TOPS.map((top) => rulePath(top, { bend: (x) => baselineLeftAt(0, x) }));

  const strokeCount = writing.reduce(
    (total, line) => total + line.glyphs.reduce((sum, glyph) => sum + glyph.strokes.length, 0),
    0,
  );

  const plainText = LINES.join(' ');

  let run = $state(0);
</script>

<svelte:head>
  <title>Bitter Water - Ink Hand</title>
</svelte:head>

<h1>Ink Hand</h1>
<p>
  Every letter is a rough stroke path laid out in flat page coordinates. The page itself is
  folded into a tent, so one transform carries the writing into perspective without redrawing a
  single glyph.
</p>

<div class="experiment-sheet">
  <Tape side="left" />
  <Tape side="right" rotate={2.5} />

  <div class="stage">
    <div class="tent">
      <div class="page page--left" aria-hidden="true">
        <svg class="sheet" viewBox="0 0 {PAGE_WIDTH} {PAGE_HEIGHT}" focusable="false">
          <g class="rules">
            {#each leftRules as d}
              <path {d} />
            {/each}
          </g>
          <path class="margin" d="M {PAGE_WIDTH - 64} 196 L {PAGE_WIDTH - 64} 704" />
        </svg>

        <div class="note">
          <p>the ink is drawn flat;<br />the fold carries it.</p>
        </div>
      </div>

      <div class="page page--right">
        <svg
          class="sheet"
          viewBox="0 0 {PAGE_WIDTH} {PAGE_HEIGHT}"
          role="img"
          aria-label="Handwritten sentence: {plainText}"
        >
          <g class="rules">
            {#each rules as d}
              <path {d} />
            {/each}
          </g>
          <path class="margin" d="M 64 196 L 64 704" />

          {#key run}
            <g class="ink">
              {#each writing as line, lineIndex (lineIndex)}
                {#each line.glyphs as glyph, glyphIndex (glyphIndex)}
                  {#each glyph.strokes as stroke, strokeIndex (strokeIndex)}
                    <path
                      d={stroke.d}
                      stroke-width={stroke.width}
                      style="--len: {stroke.length * 1.06}px; --delay: {stroke.delay}s; --duration: {stroke.duration}s"
                    />
                  {/each}
                {/each}
              {/each}
            </g>
          {/key}
        </svg>
      </div>
    </div>
  </div>

  <div class="controls">
    <Button variant="secondary" size="sm" onclick={() => (run += 1)}>Replay the writing</Button>
    <span class="stroke-count" data-stroke-count={strokeCount}>{strokeCount} strokes</span>
  </div>
</div>

<style>
  .stage {
    display: grid;
    place-items: center;
    perspective: 1600px;
    perspective-origin: 50% 42%;
    padding: clamp(var(--space-4), 5vw, var(--space-8)) var(--space-4);
  }

  .tent {
    display: flex;
    width: min(100%, 900px);
    transform-style: preserve-3d;
    transform: rotateX(13deg);
  }

  .page {
    position: relative;
    width: 50%;
    aspect-ratio: 600 / 780;
    background: var(--surface-default);
    border: 1px solid color-mix(in srgb, var(--border-default) 45%, transparent);
    box-shadow: var(--shadow-lg);
  }

  .page--left {
    border-radius: 3px 0 0 3px;
    border-right: 0;
    transform-origin: right center;
    transform: rotateY(-27deg);
  }

  .page--right {
    border-radius: 0 3px 3px 0;
    border-left: 0;
    transform-origin: left center;
    transform: rotateY(27deg);
  }

  .page--left::after,
  .page--right::after {
    content: '';
    position: absolute;
    inset: 0;
    pointer-events: none;
  }

  .page--left::after {
    background: linear-gradient(to left, rgb(0 0 0 / 0.13), transparent 24%);
  }

  .page--right::after {
    background: linear-gradient(to right, rgb(0 0 0 / 0.16), transparent 26%);
  }

  .sheet {
    display: block;
    width: 100%;
    height: 100%;
    overflow: visible;
  }

  .rules path {
    fill: none;
    stroke: color-mix(in srgb, var(--text-secondary) 30%, transparent);
    stroke-width: 1;
  }

  .margin {
    fill: none;
    stroke: color-mix(in srgb, var(--status-error) 55%, transparent);
    stroke-width: 1.2;
  }

  .ink path {
    fill: none;
    stroke: var(--text-primary);
    stroke-linecap: round;
    stroke-linejoin: round;
    stroke-dasharray: var(--len);
    stroke-dashoffset: var(--len);
    animation: write var(--duration) cubic-bezier(0.4, 0, 0.3, 1) var(--delay) forwards;
  }

  @keyframes write {
    to {
      stroke-dashoffset: 0;
    }
  }

  .note {
    position: absolute;
    top: 31%;
    left: 17%;
    right: 13%;
    transform: rotate(-1.8deg);
    padding: var(--space-4) var(--space-3);
    background: var(--surface-raised);
    border-radius: 2px;
    box-shadow: var(--shadow-sm);
    color: var(--text-secondary);
    font-size: var(--text-sm);
    line-height: var(--line-height-snug);
  }

  .note p {
    margin: 0;
  }

  .controls {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-4);
    padding: 0 var(--space-4) var(--space-6);
    border-top: 1px solid color-mix(in srgb, var(--border-default) 24%, transparent);
    padding-top: var(--space-4);
  }

  .stroke-count {
    font-family: var(--font-mono);
    font-size: var(--text-xs);
    color: var(--text-secondary);
  }

  @media (prefers-reduced-motion: reduce) {
    .ink path {
      animation: none;
      stroke-dashoffset: 0;
    }
  }

  @media (max-width: 720px) {
    .stage {
      perspective: 1200px;
      padding-inline: var(--space-2);
    }

    .tent {
      width: min(100%, 460px);
      transform: rotateX(4deg);
    }

    .page--left {
      display: none;
    }

    .page--right {
      width: 100%;
      transform: rotateY(8deg);
      transform-origin: left center;
    }
  }
</style>
