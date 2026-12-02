<script lang="ts">
  import { resolve } from '$app/paths';
  import Button from '#lib/components/ui/button/Button.svelte';
  import Typography from '#lib/components/ui/typography/Typography.svelte';

  import type { PageProps } from './$types';

  let { data }: PageProps = $props();

  const features = $derived(data.features);
  const count = $derived(features.length);
</script>

{#snippet arrow()}
  <svg class="arrow" viewBox="0 0 32 24" width="28" height="21" aria-hidden="true">
    <path
      d="M2 12c7-3 13-4 21-2M19 3l11 7-9 8"
      fill="none"
      stroke="currentColor"
      stroke-width="2.2"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  </svg>
{/snippet}

<svelte:head>
  <title>Bitter Water - Gallery</title>
</svelte:head>

<div class="gallery">
  <section class="hero" aria-labelledby="hero-title">
    <div class="hero-copy">
      <Typography variant="h1" id="hero-title">
        Welcome to my <span class="marker">digital garden</span>
      </Typography>
      <Typography variant="lead" class="hero-lead">
        This is my playful corner of the web where I tinker, create, and make splashy things with
        code. Think of it as a visualization playground and creative coding lab rolled into one.
      </Typography>
      <div class="hero-actions">
        <Button variant="primary" size="lg" href="#stations">
          Explore the Gallery
          {@render arrow()}
        </Button>
      </div>
    </div>

    <div class="spring">
      <svg viewBox="0 0 520 420" aria-hidden="true">
        <defs>
          <pattern id="pond-hatch" width="9" height="9" patternUnits="userSpaceOnUse">
            <path d="M0 9L9 0" stroke="var(--action-primary-bg)" stroke-width="0.8" opacity="0.28" />
          </pattern>
        </defs>
        <ellipse
          cx="292"
          cy="244"
          rx="152"
          ry="62"
          fill="url(#pond-hatch)"
          opacity="0.55"
        />
        <ellipse
          cx="292"
          cy="244"
          rx="152"
          ry="62"
          fill="var(--wash)"
          stroke="var(--action-primary-bg)"
          stroke-width="3"
        />
        <ellipse
          cx="292"
          cy="238"
          rx="112"
          ry="40"
          fill="none"
          stroke="var(--action-primary-bg)"
          stroke-width="1.8"
          stroke-dasharray="5 9"
        />
        <ellipse
          cx="292"
          cy="232"
          rx="66"
          ry="21"
          fill="none"
          stroke="var(--action-primary-bg)"
          stroke-width="1.6"
          opacity="0.65"
        />
        <path
          d="M292 306c-18 24-8 44 10 52s28 24 16 44"
          fill="none"
          stroke="var(--action-primary-bg)"
          stroke-width="3"
          stroke-linecap="round"
        />
        <path
          d="M174 150c0-40 34-62 58-62M156 182c0-54 48-84 80-84"
          fill="none"
          stroke="var(--action-primary-bg)"
          stroke-width="2.6"
          stroke-linecap="round"
        />
        <path
          d="M128 320l22-14M142 346l28-8M112 292l14-18"
          fill="none"
          stroke="var(--border-default)"
          stroke-width="2.2"
          stroke-linecap="round"
        />
        <path
          d="M432 54c0 0-28 32-28 51a28 28 0 0 0 56 0c0-19-28-51-28-51Z"
          fill="var(--action-primary-bg)"
          stroke="var(--border-strong)"
          stroke-width="3"
          stroke-linejoin="round"
        />
        <path
          d="M394 312c10-6 20-6 30 0M382 334c14-8 28-8 42 0"
          fill="none"
          stroke="var(--border-default)"
          stroke-width="2"
          stroke-linecap="round"
        />
      </svg>
      <p class="spring-label">the spring · {count} experiments live</p>
    </div>

    <aside class="field-note" aria-label="Field note">
      <span class="field-note-label">FIELD NOTE</span>
      <p>Everything here runs live. Poke the controls, break nothing.</p>
    </aside>
  </section>

  <section class="downstream" id="stations" aria-labelledby="downstream-title">
    <h2 id="downstream-title" class="visually-hidden">Experiments downstream</h2>
    <div class="stream-column">
      <svg
        class="stream"
        viewBox="0 0 120 1000"
        preserveAspectRatio="none"
        aria-hidden="true"
        data-stream
      >
        <defs>
          <filter id="stream-wobble" x="-30%" y="-5%" width="160%" height="110%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.014"
              numOctaves="2"
              seed="9"
              result="noise"
            />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="6" />
          </filter>
        </defs>
        <path
          class="stream-wash"
            d="M60 0C78 96 40 168 58 258S36 432 54 526s-16 176 4 270 42 148 22 204"
            fill="none"
            stroke="var(--wash)"
            stroke-width="26"
            stroke-linecap="round"
            opacity="0.75"
            vector-effect="non-scaling-stroke"
          filter="url(#stream-wobble)"
        />
        <path
          class="stream-ink"
            d="M60 0C78 96 40 168 58 258S36 432 54 526s-16 176 4 270 42 148 22 204"
            fill="none"
            stroke="var(--action-primary-bg)"
            stroke-width="2.6"
            stroke-linecap="round"
            vector-effect="non-scaling-stroke"
          filter="url(#stream-wobble)"
        />
        <path
          d="M60 0C78 96 40 168 58 258S36 432 54 526s-16 176 4 270 42 148 22 204"
          fill="none"
          stroke="var(--text-primary)"
          stroke-width="1.2"
          stroke-dasharray="2 11"
          stroke-linecap="round"
          vector-effect="non-scaling-stroke"
        />
      </svg>

      <ol class="stations" role="list">
        {#each features as feature, index (feature.slug)}
          <li
            class:right={index % 2 === 1}
            class="station-slot"
            style:--station-delay={`${index * 90}ms`}
          >
            <a
              class="station"
              href={resolve(feature.href)}
              aria-labelledby={`station-title-${feature.slug}`}
            >
              <span class="station-no">{String(index + 1).padStart(2, '0')}</span>
              <h3 id={`station-title-${feature.slug}`}>{feature.metadata.title}</h3>
              <p>{feature.metadata.description}</p>
              <span class="station-go">Visit station {@render arrow()}</span>
            </a>
          </li>
        {/each}
      </ol>
    </div>
  </section>

</div>

<style>
  .gallery {
    padding-top: var(--space-6);
  }

  .hero {
    position: relative;
    display: grid;
    grid-template-columns: minmax(0, 1.15fr) minmax(280px, 0.85fr);
    grid-template-areas:
      'copy spring'
      'copy note';
    gap: var(--space-4) var(--space-8);
    align-items: center;
    padding: var(--space-8) 0 var(--space-12);
  }

  .hero-copy {
    grid-area: copy;
    max-width: 40rem;
  }

  .hero-copy :global(.ui-typography--h1) {
    margin-top: 0;
    max-width: 15ch;
  }

  :global(.hero-lead) {
    max-width: 42ch;
    margin-top: var(--space-5);
  }

  .hero-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-4) var(--space-6);
    margin-top: var(--space-8);
  }

  .spring {
    grid-area: spring;
    align-self: end;
    position: relative;
    aspect-ratio: 52 / 42;
  }

  .spring svg {
    width: 100%;
    height: 100%;
    overflow: visible;
  }

  .spring-label {
    position: absolute;
    left: 2%;
    bottom: -1.4rem;
    margin: 0;
    font-family: var(--font-mono);
    font-size: var(--text-xs);
    letter-spacing: 0.06em;
    color: var(--text-secondary);
    transform: rotate(-1.4deg);
  }

  .field-note {
    grid-area: note;
    align-self: start;
    margin-top: var(--space-4);
    justify-self: start;
    box-sizing: border-box;
    width: 100%;
    max-width: 18rem;
    padding: var(--space-3) var(--space-4);
    background: var(--marker-soft);
    border: var(--stroke) solid var(--border-strong);
    border-radius: var(--sketch-radius-alt);
    box-shadow: var(--shadow-sm);
    transform: rotate(1.1deg);
    color: var(--text-primary);
  }

  .field-note-label {
    display: block;
    font-family: var(--font-mono);
    font-size: 0.66rem;
    letter-spacing: 0.16em;
    color: var(--link-color);
    margin-bottom: var(--space-1);
  }

  .field-note p {
    margin: 0;
    font-size: var(--text-base);
    line-height: var(--line-height-snug);
  }

  .downstream {
    position: relative;
    padding: var(--space-8) 0 var(--space-12);
  }

  .stream-column {
    position: relative;
    max-width: 62rem;
    margin: 0 auto;
    padding: var(--space-8) 0;
  }

  .stream {
    position: absolute;
    top: 0;
    bottom: 0;
    left: 50%;
    width: 9rem;
    height: 100%;
    transform: translateX(-50%);
    z-index: 0;
    overflow: visible;
  }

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
  }

  .station h3 {
    margin: 0 0 var(--space-1);
    font-size: var(--text-2xl);
    font-weight: var(--font-normal);
  }

  .station p {
    margin: 0 0 var(--space-3);
    color: var(--text-secondary);
    line-height: var(--line-height-snug);
    font-size: var(--text-base);
  }

  .station-go {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    font-size: var(--text-base);
    color: var(--link-color);
  }

  .visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  @media (prefers-reduced-motion: no-preference) {
    .stream {
      animation: reveal-stream 1.5s var(--ease-ink) 200ms both;
    }

    .station {
      animation: ink-in 620ms var(--ease-ink) both;
      animation-delay: calc(180ms + var(--station-delay, 0ms));
    }

    @keyframes reveal-stream {
      from {
        clip-path: inset(0 0 100% 0);
      }
      to {
        clip-path: inset(0);
      }
    }

    @keyframes ink-in {
      from {
        opacity: 0;
        transform: translateY(14px) rotate(-0.8deg);
      }
    }
  }

  @media (max-width: 900px) {
    .hero {
      grid-template-columns: minmax(0, 1fr);
      grid-template-areas:
        'copy'
        'spring'
        'note';
      gap: var(--space-6);
    }

    .spring {
      max-width: 30rem;
      margin: 0 auto;
      width: 100%;
    }

    .field-note {
      justify-self: end;
    }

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

    .stream {
      left: 1.1rem;
      transform: none;
      width: 3.6rem;
    }

    .station-slot.right .station,
    .station-slot .station {
      transform: rotate(-0.4deg);
    }
  }

  @media (max-width: 560px) {
    .hero {
      padding-top: var(--space-4);
    }

    .hero-actions {
      align-items: flex-start;
    }
  }
</style>
