<script lang="ts">
  import { resolve } from '$app/paths';

  import HomeView from '#lib/components/app/home/HomeView.svelte';
  import StreamLabPanel from '#lib/components/app/home/StreamLabPanel.svelte';
  import {
    defaultStreamConfig,
    type StreamConfig,
  } from '#lib/components/app/home/stream-config.ts';

  import type { PageProps } from './$types';

  let { data }: PageProps = $props();

  const features = $derived(data.features);

  let config = $state<StreamConfig>({ ...defaultStreamConfig });
  let autoReplay = $state(true);
  let replayToken = $state(0);
  let previousConfig = JSON.stringify(config);

  $effect(() => {
    const serialized = JSON.stringify(config);

    if (serialized === previousConfig) return;

    previousConfig = serialized;

    if (!autoReplay) return;

    const timeout = setTimeout(() => {
      replayToken += 1;
    }, 80);

    return () => clearTimeout(timeout);
  });
</script>

<svelte:head>
  <title>Bitter Water - Stream Lab</title>
  <meta name="robots" content="noindex" />
</svelte:head>

<div class="lab">
  <section class="preview" aria-label="Home page stream preview">
    <div class="preview-bar">
      <p><strong>Live preview</strong> <span>Home page</span></p>
      <a href={resolve('/')}>Open home</a>
    </div>
    <div class="preview-frame">
      <HomeView {features} {config} {replayToken} />
    </div>
  </section>

  <StreamLabPanel
    {config}
    bind:autoReplay
    onreplay={() => {
      replayToken += 1;
    }}
  />
</div>

<style>
  .lab {
    --lab-width: min(94rem, calc(100vw - var(--space-8)));
    display: grid;
    grid-template-columns: minmax(0, 1fr) 22rem;
    width: var(--lab-width);
    margin-inline: calc((100% - var(--lab-width)) / 2);
    gap: var(--space-5);
    align-items: start;
    padding-top: var(--space-2);
  }

  .preview {
    min-width: 0;
  }

  .preview-bar {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--space-4);
    margin-bottom: var(--space-2);
    color: var(--text-secondary);
    font-size: var(--text-sm);
  }

  .preview-bar p {
    margin: 0;
  }

  .preview-bar strong {
    color: var(--text-primary);
    font-weight: var(--font-medium);
  }

  .preview-bar span {
    margin-left: var(--space-1);
  }

  .preview-frame {
    overflow: clip;
    border: var(--stroke-thin) solid var(--border-default);
    border-radius: var(--radius-lg);
    background: var(--surface-page);
  }

  @media (max-width: 1100px) {
    .lab {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
