<script lang="ts">
  import HomeView from '#lib/components/app/home/HomeView.svelte';

  import type { PageProps } from './$types';

  let { data }: PageProps = $props();

  const features = $derived(data.features);
</script>

<svelte:head>
  <title>Bitter Water - Home</title>
</svelte:head>

<HomeView {features} />
