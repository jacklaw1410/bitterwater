<script lang="ts">
  import type { InkPage } from '../writing';
  import {
    MARGIN_X,
    PAGE_BOTTOM,
    PAGE_HEIGHT,
    PAGE_WIDTH,
    coverShape,
    pageShape,
    rulesFor,
    stackShape,
  } from '../geometry';
  import type { InkPlayer } from '../player';

  let {
    pages,
    player,
    time,
    tilt,
  }: { pages: InkPage[]; player: InkPlayer; time: number; tilt: number } = $props();

  let board: HTMLDivElement | undefined = $state();

  const sides = {
    left: { from: 0, to: 1, marginX: MARGIN_X, hubX: PAGE_WIDTH },
    right: { from: 1, to: 0, marginX: PAGE_WIDTH - MARGIN_X, hubX: 0 },
  } as const;

  $effect(() => {
    if (!board) return;
    player.detach();
    player.attach(board);
    return () => player.detach();
  });

  $effect(() => {
    player.seek(time);
  });
</script>

<div class="stage" data-thumbnail-target>
  <div class="book" bind:this={board} aria-hidden="true">
    <div class="tent" style="--tilt: {tilt}deg">
      {#each pages as page (page.side)}
        {@const side = sides[page.side]}
        <div class="page page--{page.side}">
          <svg
            class="sheet"
            viewBox="0 0 {PAGE_WIDTH} {PAGE_HEIGHT}"
            focusable="false"
            aria-hidden="true"
          >
            <defs>
              <clipPath id="clip-{page.side}">
                <path d={pageShape(page.side)} />
              </clipPath>
              <linearGradient id="gutter-{page.side}" x1={side.from} y1="0" x2={side.to} y2="0">
                <stop offset="0.72" stop-color="var(--ink-900)" stop-opacity="0" />
                <stop offset="1" stop-color="var(--ink-900)" stop-opacity="0.2" />
              </linearGradient>
              <radialGradient id="spine-base-{page.side}">
                <stop offset="0" stop-color="var(--ink-900)" stop-opacity="0.22" />
                <stop offset="1" stop-color="var(--ink-900)" stop-opacity="0" />
              </radialGradient>
            </defs>

            <path class="cover-shape" d={coverShape(page.side)} />
            <path class="stack-shape" d={stackShape(page.side)} />
            <path class="page-shape" d={pageShape(page.side)} />
            <path d={pageShape(page.side)} fill="url(#gutter-{page.side})" />

            <g clip-path="url(#clip-{page.side})">
              <ellipse
                cx={side.hubX}
                cy={PAGE_BOTTOM}
                rx="86"
                ry="30"
                fill="url(#spine-base-{page.side})"
              />

              <g class="rules">
                {#each rulesFor(page.side) as d}
                  <path {d} />
                {/each}
              </g>
              <path class="margin" d="M {side.marginX} 196 L {side.marginX} 704" />

              <g class="ink">
                {#each page.glyphs as glyph, glyphIndex (glyphIndex)}
                  {#each glyph.strokes as stroke, strokeIndex (strokeIndex)}
                    <path
                      d={stroke.d}
                      pathLength="1"
                      stroke-width={stroke.width}
                      data-stroke-start={stroke.start.toFixed(3)}
                      data-stroke-end={stroke.end.toFixed(3)}
                    />
                  {/each}
                {/each}
              </g>
            </g>
          </svg>
        </div>
      {/each}
    </div>
  </div>
</div>

<style>
  .stage {
    display: grid;
    place-items: center;
    perspective: 1800px;
    perspective-origin: 50% 45%;
    padding: clamp(var(--space-2), 2vw, var(--space-4)) var(--space-2);
  }

  .book {
    width: min(100%, 940px);
    transform-style: preserve-3d;
  }

  .tent {
    display: flex;
    transform-style: preserve-3d;
    transform: rotateX(var(--tilt, 18deg));
  }

  .page {
    position: relative;
    width: 50%;
    aspect-ratio: 600 / 780;
  }

  .sheet {
    display: block;
    width: 100%;
    height: 100%;
    overflow: visible;
  }

  .cover-shape {
    fill: color-mix(in srgb, var(--ink-500) 26%, var(--paper-50));
    stroke: color-mix(in srgb, var(--ink-500) 55%, transparent);
    stroke-width: 1;
  }

  .stack-shape {
    fill: var(--paper-100);
    stroke: color-mix(in srgb, var(--ink-500) 40%, transparent);
    stroke-width: 1;
  }

  .page-shape {
    fill: var(--paper-50);
    stroke: color-mix(in srgb, var(--ink-500) 45%, transparent);
    stroke-width: 1;
  }

  .rules path {
    fill: none;
    stroke: color-mix(in srgb, var(--ink-500) 30%, transparent);
    stroke-width: 1;
  }

  .margin {
    fill: none;
    stroke: color-mix(in srgb, var(--error-600) 55%, transparent);
    stroke-width: 1.2;
  }

  .ink path {
    fill: none;
    stroke: var(--ink-900);
    mix-blend-mode: multiply;
    stroke-linecap: round;
    stroke-linejoin: round;
    stroke-dasharray: 1;
    stroke-dashoffset: 1;
  }

  @media (max-width: 720px) {
    .stage {
      perspective: 1200px;
      padding-inline: var(--space-1);
    }
  }
</style>
