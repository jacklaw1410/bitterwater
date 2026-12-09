<script lang="ts">
  import type { InkPage } from '../writing';
  import {
    COVER_DEPTH,
    COVER_FORE,
    PAGE_BOTTOM,
    PAGE_HEIGHT,
    PAGE_WIDTH,
    STACK_DEPTH,
    STACK_FORE,
    edgeShape,
    marginLine,
    pageShape,
    projectY,
    rulesFor,
  } from '../geometry';
  import { projectStroke } from '../glyphs';
  import type { InkPlayer } from '../player';

  let {
    pages,
    player,
    time,
    tilt,
  }: { pages: InkPage[]; player: InkPlayer; time: number; tilt: number } = $props();

  let board: HTMLDivElement | undefined = $state();
  let tent: HTMLDivElement | undefined = $state();
  let pageIndex = $state(0);

  const scrollToPage = (index: number) => {
    pageIndex = index;
    const reduce =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    tent?.scrollTo({ left: index * tent.clientWidth, behavior: reduce ? 'auto' : 'smooth' });
  };

  const syncPage = () => {
    if (!tent) return;
    pageIndex = Math.round(tent.scrollLeft / Math.max(1, tent.clientWidth));
  };

  const sides = {
    left: { from: 0, to: 1, hubX: PAGE_WIDTH },
    right: { from: 1, to: 0, hubX: 0 },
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
    <div class="tent" bind:this={tent} onscroll={syncPage}>
      {#each pages as page (page.side)}
        {@const side = sides[page.side]}
        <div class="page page--{page.side}">
          <svg
            class="page-svg"
            viewBox="0 0 {PAGE_WIDTH} {PAGE_HEIGHT}"
            focusable="false"
            aria-hidden="true"
          >
            <defs>
              <clipPath id="clip-{page.side}">
                <path d={pageShape(page.side, tilt)} />
              </clipPath>
              <linearGradient id="gutter-{page.side}" x1={side.from} y1="0" x2={side.to} y2="0">
                <stop offset="0.82" stop-color="var(--ink-900)" stop-opacity="0" />
                <stop offset="0.94" stop-color="var(--ink-900)" stop-opacity="0.06" />
                <stop offset="1" stop-color="var(--ink-900)" stop-opacity="0.32" />
              </linearGradient>
              <radialGradient id="spine-base-{page.side}">
                <stop offset="0" stop-color="var(--ink-900)" stop-opacity="0.3" />
                <stop offset="1" stop-color="var(--ink-900)" stop-opacity="0" />
              </radialGradient>
            </defs>

            <path class="cover-shape" d={edgeShape(page.side, tilt, COVER_DEPTH, COVER_FORE)} />
            <path class="stack-shape" d={edgeShape(page.side, tilt, STACK_DEPTH, STACK_FORE)} />
            <path class="page-shape" d={pageShape(page.side, tilt)} />
            <path d={pageShape(page.side, tilt)} fill="url(#gutter-{page.side})" />

            <g clip-path="url(#clip-{page.side})">
              <ellipse
                cx={side.hubX}
                cy={projectY(side.hubX, PAGE_BOTTOM, page.side, tilt)}
                rx="86"
                ry={30 * Math.cos((tilt * Math.PI) / 180)}
                fill="url(#spine-base-{page.side})"
              />

              <g class="rules">
                {#each rulesFor(page.side, tilt) as d}
                  <path {d} />
                {/each}
              </g>
              <path class="margin" d={marginLine(page.side, tilt)} />

              <g class="ink">
                {#each page.glyphs as glyph, glyphIndex (glyphIndex)}
                  {#each glyph.strokes as stroke, strokeIndex (strokeIndex)}
                    <path
                      d={projectStroke(stroke, page.side, tilt)}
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
  <nav class="pager" aria-label="Notebook pages">
    {#each pages as page, index (page.side)}
      <button
        type="button"
        class="dot"
        class:active={index === pageIndex}
        aria-label="Show page {index + 1}"
        aria-current={index === pageIndex ? 'page' : undefined}
        onclick={() => scrollToPage(index)}
      ></button>
    {/each}
  </nav>
</div>

<style>
  .stage {
    display: grid;
    place-items: center;
    padding: clamp(var(--space-2), 2vw, var(--space-4)) var(--space-2);
  }

  .book {
    width: min(100%, 940px);
  }

  .tent {
    display: flex;
  }

  .page {
    position: relative;
    width: 50%;
    aspect-ratio: 600 / 780;
  }

  .page-svg {
    display: block;
    width: 100%;
    height: 100%;
    overflow: visible;
  }

  .cover-shape {
    fill: color-mix(in srgb, var(--ink-500) 26%, var(--paper-50));
  }

  .stack-shape {
    fill: var(--paper-100);
  }

  .page-shape {
    fill: var(--paper-50);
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

  .pager {
    display: none;
  }

  .dot {
    position: relative;
    width: 44px;
    height: 44px;
    padding: 0;
    border: 0;
    background: transparent;
    cursor: pointer;
  }

  .dot::before {
    content: '';
    position: absolute;
    top: 50%;
    left: 50%;
    width: 8px;
    height: 8px;
    border-radius: 999px;
    background: color-mix(in srgb, var(--ink-500) 45%, transparent);
    transform: translate(-50%, -50%);
  }

  .dot.active::before {
    background: var(--text-primary);
  }

  .dot:focus-visible {
    outline: none;
  }

  .dot:focus-visible::before {
    box-shadow: 0 0 0 2px var(--border-focus);
  }

  @media (max-width: 640px) {
    .stage {
      padding-inline: var(--space-1);
    }

    .tent {
      overflow-x: auto;
      scroll-snap-type: x mandatory;
      scrollbar-width: none;
      -webkit-overflow-scrolling: touch;
    }

    .tent::-webkit-scrollbar {
      display: none;
    }

    .page {
      flex: 0 0 100%;
      width: 100%;
      scroll-snap-align: start;
    }

    .pager {
      display: flex;
      justify-content: center;
      gap: var(--space-1);
    }
  }
</style>
