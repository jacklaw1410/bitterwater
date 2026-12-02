<script lang="ts">
  import { resolve } from '$app/paths';
  import type { RouteId } from '$app/types';

  import Arrow from './Arrow.svelte';

  interface Props {
    features: Array<{
      slug: string;
      href: RouteId;
      metadata: { title: string; description: string; thumbnail?: string };
    }>;
  }

  let { features }: Props = $props();
</script>

<ol class="stations" role="list">
  {#each features as feature, index (feature.slug)}
    <li
      class:right={index % 2 === 1}
      class="station-slot"
      style:--station-delay={`${index * 90}ms`}
    >
      <a
        class="station"
        class:has-thumb={Boolean(feature.metadata.thumbnail)}
        href={resolve(feature.href)}
        aria-labelledby={`station-title-${feature.slug}`}
      >
        <span class="station-no">{String(index + 1).padStart(2, '0')}</span>
        {#if feature.metadata.thumbnail}
          <img
            class="station-thumb"
            src={feature.metadata.thumbnail}
            alt=""
            width="104"
            height="78"
            loading="lazy"
          />
        {/if}
        <h3 id={`station-title-${feature.slug}`}>{feature.metadata.title}</h3>
        <p>{feature.metadata.description}</p>
        <span class="station-go">Visit station <Arrow /></span>
      </a>
    </li>
  {/each}
</ol>

<style>
  .stations {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: var(--space-12);
    margin: 0;
    padding: 0;
    list-style: none;
    z-index: 1;
  }

  .station-slot {
    width: min(27rem, 46%);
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
    padding: var(--space-4) var(--space-5) var(--space-4);
    background: var(--surface-default);
    border: var(--stroke) solid var(--border-default);
    border-radius: var(--sketch-radius);
    box-shadow: var(--shadow-sm);
    color: var(--text-primary);
    text-decoration: none;
    transform: rotate(-0.5deg);
    transition:
      transform var(--duration-normal) var(--ease-out-bounce),
      box-shadow var(--duration-normal) var(--ease-in-out),
      border-color var(--duration-fast) var(--ease-in-out);
  }

  .station-slot.right .station {
    border-radius: var(--sketch-radius-alt);
    transform: rotate(0.6deg);
  }

  .station.has-thumb {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 6.5rem;
    grid-template-areas:
      'no thumb'
      'title thumb'
      'desc thumb'
      'go thumb';
    column-gap: var(--space-4);
    align-items: start;
  }

  .station-thumb {
    grid-area: thumb;
    width: 6.5rem;
    aspect-ratio: 4 / 3;
    object-fit: cover;
    border: var(--stroke) solid var(--border-default);
    border-radius: var(--sketch-radius);
    box-shadow: var(--shadow-sm);
    transform: rotate(1.6deg);
  }

  .station::before {
    content: '';
    position: absolute;
    top: -11px;
    left: 1.4rem;
    width: 4.6rem;
    height: 1.3rem;
    background: color-mix(in srgb, var(--marker-soft) 70%, transparent);
    border-left: 1px dashed color-mix(in srgb, var(--text-primary) 25%, transparent);
    border-right: 1px dashed color-mix(in srgb, var(--text-primary) 25%, transparent);
    transform: rotate(-3deg);
    border-radius: 1px;
  }

  .station-slot.right .station::before {
    left: auto;
    right: 1.4rem;
    transform: rotate(2.6deg);
  }

  /* The short leader from the sheet to the stream */
  .station::after {
    content: '';
    position: absolute;
    top: 50%;
    right: calc(-1 * var(--space-8));
    width: var(--space-8);
    height: 2px;
    background: var(--action-primary-bg);
    opacity: 0.55;
    transform: rotate(-2deg);
  }

  .station-slot.right .station::after {
    right: auto;
    left: calc(-1 * var(--space-8));
  }

  .station:hover,
  .station:focus-visible {
    transform: translateY(-3px) rotate(0deg);
    box-shadow: var(--shadow-md);
    border-color: var(--border-strong);
  }

  .station-no {
    display: block;
    font-family: var(--font-mono);
    font-size: var(--text-xs);
    letter-spacing: 0.14em;
    color: var(--link-color);
    margin-bottom: var(--space-1);
    grid-area: no;
  }

  .station h3 {
    grid-area: title;
    margin: 0 0 var(--space-1);
    font-size: var(--text-2xl);
    font-weight: var(--font-normal);
  }

  .station p {
    grid-area: desc;
    margin: 0 0 var(--space-3);
    color: var(--text-secondary);
    line-height: var(--line-height-snug);
    font-size: var(--text-base);
  }

  .station-go {
    grid-area: go;
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    font-size: var(--text-base);
    color: var(--link-color);
  }

  @media (prefers-reduced-motion: no-preference) {
    .station {
      animation: ink-in 620ms var(--ease-ink) both;
      animation-delay: calc(180ms + var(--station-delay, 0ms));
    }

    @keyframes ink-in {
      from {
        opacity: 0;
        transform: translateY(14px) rotate(-0.8deg);
      }
    }
  }

  @media (max-width: 900px) {
    .station-slot,
    .station-slot.right {
      width: auto;
      margin: 0 0 0 4.8rem;
      padding-left: 0;
      padding-right: 0;
    }

    .station::after,
    .station-slot.right .station::after {
      right: auto;
      left: -3.7rem;
      width: 3.7rem;
    }

    .station-slot.right .station,
    .station-slot .station {
      transform: rotate(-0.4deg);
    }
  }

  @media (max-width: 560px) {
    .station.has-thumb {
      grid-template-columns: minmax(0, 1fr);
      grid-template-areas:
        'thumb'
        'no'
        'title'
        'desc'
        'go';
      row-gap: var(--space-2);
    }

    .station-thumb {
      width: 100%;
      aspect-ratio: 16 / 9;
    }
  }
</style>
