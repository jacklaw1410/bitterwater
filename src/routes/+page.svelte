<script lang="ts">
  import HomeView from '#lib/components/app/home/HomeView.svelte';

  import type { PageProps } from './$types';

  let { data }: PageProps = $props();

  const features = $derived(data.features);
  const canonical = $derived(data.canonical);
</script>

<svelte:head>
  <title>Bitter Water - Home</title>
  <meta
    name="description"
    content="Interactive experiments, animations, simulations, and data-driven art in a digital garden called Bitter Water."
  />
  {#if canonical}
    <link rel="canonical" href={canonical} />
    <meta property="og:url" content={canonical} />
  {/if}
  <meta property="og:type" content="website" />
  <meta property="og:title" content="Bitter Water - Home" />
  <meta
    property="og:description"
    content="Interactive experiments, animations, simulations, and data-driven art in a digital garden called Bitter Water."
  />
  <meta name="twitter:card" content="summary" />
  <meta name="twitter:title" content="Bitter Water - Home" />
  <meta
    name="twitter:description"
    content="Interactive experiments, animations, simulations, and data-driven art in a digital garden called Bitter Water."
  />
</svelte:head>

<HomeView {features} />
