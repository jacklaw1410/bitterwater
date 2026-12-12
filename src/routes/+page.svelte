<script lang="ts">
  import HomeView from '#lib/components/app/home/HomeView.svelte';

  import type { PageProps } from './$types';

  let { data }: PageProps = $props();

  const features = $derived(data.features);
  const canonical = $derived(data.canonical);
  const rssUrl = $derived(data.rssUrl);

  const jsonLd = $derived(
    `<script type="application/ld+json">${JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'Bitter Water',
      ...(canonical ? { url: canonical } : {}),
    }).replaceAll('<', '\\u003c')}</${'script'}>`,
  );
</script>

<svelte:head>
  <title>Bitter Water - Home</title>
  <meta
    name="description"
    content="Bitter Water is a digital garden of interactive experiments, animations, simulations, and data-driven art."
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
    content="Bitter Water is a digital garden of interactive experiments, animations, simulations, and data-driven art."
  />
  {#if rssUrl}
    <link rel="alternate" type="application/rss+xml" title="Bitter Water" href={rssUrl} />
  {/if}
  {@html jsonLd}
</svelte:head>

<HomeView {features} />
