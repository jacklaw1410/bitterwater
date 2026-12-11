<script lang="ts">
  import { resolve } from '$app/paths';

  import type { Feature } from '#lib/features.ts';

  import InkFrame from '#lib/components/app/paper/InkFrame.svelte';
  import Tape from '#lib/components/app/paper/Tape.svelte';

  import {
    defaultStreamConfig,
    revealDelayMs,
    streamSpineX,
    type StreamConfig,
  } from '#lib/components/app/home/stream-config.ts';

  interface Props {
    features: Feature[];
    config?: StreamConfig;
  }

  let { features, config = defaultStreamConfig }: Props = $props();

  const revealAt = (index: number): number =>
    0.3 + (features.length <= 1 ? 0.56 : (index / (features.length - 1)) * 0.56);

  const revealDelay = (index: number): string =>
    `${revealDelayMs(config, revealAt(index)) + config.stagger * index}ms`;

  /** Reach the wavy spine from the card edge, measured after layout settles. */
  const aimConnector = (node: HTMLElement) => {
    const column = node.closest('.stream-column');
    let frame = 0;
    let destroyed = false;

    const measure = () => {
      frame = 0;
      if (destroyed) return;

      const stream = column?.querySelector<HTMLElement>('.stream');
      const flow = column?.querySelector<SVGElement>('.stream-flow--ink');
      if (!stream || !flow) return;

      const station = node.getBoundingClientRect();
      const flowBox = flow.getBoundingClientRect();
      const streamBox = stream.getBoundingClientRect();
      if (flowBox.height === 0 || streamBox.width === 0) return;

      const progress = (station.top + station.height / 2 - flowBox.top) / flowBox.height;
      const spine = streamSpineX(config, progress * 1000);
      const target = streamBox.left + (spine / 100) * streamBox.width;
      const distance =
        target < station.left + station.width / 2
          ? station.left - target
          : target - station.right;

      node.style.setProperty('--station-connector-length', `${Math.max(0, distance)}px`);
    };

    const schedule = () => {
      if (frame || destroyed) return;
      frame = requestAnimationFrame(measure);
    };

    const observer = new ResizeObserver(schedule);
    observer.observe(node);
    if (node.parentElement) observer.observe(node.parentElement);
    if (column) observer.observe(column);
    schedule();
    void document.fonts?.ready.then(schedule);

    return {
      destroy() {
        destroyed = true;
        observer.disconnect();
        if (frame) cancelAnimationFrame(frame);
      },
    };
  };
</script>

<ol class="stations" role="list">
  {#each features as feature, index (feature.slug)}
    <li
      class:right={index % 2 === 1}
      class="station-slot"
      data-reveal
      style:--reveal-delay={revealDelay(index)}
    >
      <a
        class="station"
        class:has-thumb={Boolean(feature.metadata.thumbnail)}
        href={resolve(feature.href as '/')}
        aria-labelledby={`station-title-${feature.slug}`}
        use:aimConnector
      >
        <div class="station-surface">
          <InkFrame radius={index % 2 === 1 ? 16 : 14} seed={index + 3} />
          <enhanced:img
            class="station-thumb"
            src={feature.metadata.thumbnail}
            alt={`${feature.metadata.title} preview`}
            sizes="(max-width: 560px) 80px, 104px"
            loading="lazy"
          />
          <h3 id={`station-title-${feature.slug}`}>{feature.metadata.title}</h3>
          <p>{feature.metadata.description}</p>
        </div>
        <Tape
          side={index % 2 === 1 ? 'right' : 'left'}
          inset="1.4rem"
          width="4.6rem"
          rotate={index % 2 === 1 ? 2.6 : -3}
          top="-11px"
          tone="marker"
        />
      </a>
    </li>
  {/each}
</ol>

<style>
  .stations {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 0;
    margin: 0;
    padding: 0;
    list-style: none;
    z-index: 1;
  }

  @media (min-width: 901px) {
    .station-slot + .station-slot {
      margin-top: calc(-1 * var(--space-8));
    }
  }

  .station-slot {
    width: min(26.25rem, 46%);
    margin-right: auto;
    padding-right: var(--space-8);
  }

  .station-slot.right {
    margin-left: auto;
    margin-right: 0;
    padding-right: 0;
    padding-left: var(--space-8);
  }

  .station {
    position: relative;
    display: block;
    perspective: 50rem;
    perspective-origin: var(--station-anchor);
    color: var(--text-primary);
    text-decoration: none;
    --station-tilt: -0.5deg;
    --station-anchor: 3.7rem 0;
    --station-connector: calc(var(--space-12) + var(--space-3));
    rotate: var(--station-tilt);
  }

  .station-surface {
    position: relative;
    display: block;
    padding: var(--space-4) var(--space-5) var(--space-4);
    background: var(--surface-default);
    border: var(--stroke) solid transparent;
    border-radius: var(--sketch-radius);
    box-shadow: var(--shadow-sm);
    transform-origin: var(--station-anchor);
    transform: rotateX(0deg);
    transition:
      transform 170ms var(--ease-in-out),
      box-shadow var(--duration-normal) var(--ease-in-out),
      background-color var(--duration-fast) var(--ease-in-out);
  }

  .station-slot.right .station {
    --station-tilt: 0.6deg;
    --station-anchor: calc(100% - 3.7rem) 0;
  }

  .station-slot.right .station-surface {
    border-radius: var(--sketch-radius-alt);
  }

  .station.has-thumb .station-surface {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 6.5rem;
    grid-template-areas:
      'title thumb'
      'desc thumb';
    column-gap: var(--space-4);
    align-items: start;
  }

  /* <enhanced:img> emits <picture><img>; the picture is the grid item, so it owns the thumb area. */
  .station.has-thumb .station-surface :global(picture) {
    grid-area: thumb;
  }

  .station-thumb {
    width: 6.5rem;
    aspect-ratio: 4 / 3;
    object-fit: cover;
    border: var(--stroke) solid var(--border-default);
    border-radius: var(--sketch-radius);
    box-shadow: var(--shadow-sm);
    transform: rotate(1.6deg);
  }

  /* The leader from the sheet to the stream */
  .station::after {
    content: '';
    position: absolute;
    top: 50%;
    right: calc(-1 * var(--station-connector-length, var(--station-connector)));
    width: var(--station-connector-length, var(--station-connector));
    height: 2px;
    background: var(--action-primary-bg);
    opacity: 0.55;
    transform: rotate(-2deg);
  }

  .station-slot.right .station::after {
    right: auto;
    left: calc(-1 * var(--station-connector-length, var(--station-connector)));
  }

  .station:hover,
  .station:focus-visible {
    --ink-frame-color: var(--border-strong);
  }

  .station:hover .station-surface,
  .station:focus-visible .station-surface {
    background: var(--surface-raised);
    box-shadow: var(--shadow-lg);
    transform: rotateX(14deg);
    transition:
      transform 300ms var(--ease-ink),
      box-shadow var(--duration-normal) var(--ease-in-out),
      background-color var(--duration-fast) var(--ease-in-out);
  }

  .station h3 {
    grid-area: title;
    margin: 0 0 var(--space-1);
    font-size: var(--text-2xl);
    font-weight: var(--font-normal);
  }

  .station p {
    grid-area: desc;
    margin: 0;
    color: var(--text-secondary);
    line-height: var(--line-height-snug);
    font-size: var(--text-base);
  }

  @media (prefers-reduced-motion: reduce) {
    .station-surface {
      transition:
        box-shadow var(--duration-normal) var(--ease-in-out),
        background-color var(--duration-fast) var(--ease-in-out);
    }

    .station:hover .station-surface,
    .station:focus-visible .station-surface {
      transform: none;
    }
  }

  @container (max-width: 900px) {
    .stations {
      gap: var(--space-10);
    }

    .station-slot,
    .station-slot.right {
      width: auto;
      margin: 0 var(--stream-mobile-gutter) 0 0;
      padding-left: 0;
      padding-right: 0;
    }

    .station::after,
    .station-slot.right .station::after {
      right: calc(-1 * var(--station-connector-length, var(--station-connector)));
      left: auto;
      width: var(--station-connector-length, var(--station-connector));
    }

    .station-slot .station {
      --station-tilt: -0.4deg;
      --station-connector: calc(var(--stream-mobile-width) / 2 + var(--space-1));
    }
  }

  @media (max-width: 560px) {
    .station-surface {
      padding: var(--space-3) var(--space-4);
    }

    .station.has-thumb .station-surface {
      --station-thumb-size: 5rem;
      grid-template-columns: minmax(0, 1fr) var(--station-thumb-size);
      column-gap: var(--space-3);
    }

    .station h3 {
      font-size: var(--text-lg);
    }

    .station p {
      font-size: var(--text-sm);
    }

    .station-thumb {
      box-sizing: border-box;
      width: var(--station-thumb-size);
      height: var(--station-thumb-size);
    }
  }
</style>
