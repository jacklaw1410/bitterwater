<script lang="ts">
  import { asset } from '$app/paths';
  import { page } from '$app/state';
  import Header from '#lib/components/app/layout/Header.svelte';
  import RouteLoading from '#lib/components/app/RouteLoading.svelte';
  import { rootRelativeAssetUrl } from '#lib/site.ts';
  let { children } = $props();

  const assetHref = (file: Parameters<typeof asset>[0]) =>
    rootRelativeAssetUrl(asset(file), page.url.href);
</script>

<svelte:head>
  <link rel="icon" type="image/x-icon" sizes="48x48" href={assetHref('favicon.ico')} />
  <link rel="icon" type="image/png" sizes="48x48" href={assetHref('favicon-48x48.png')} />
  <link rel="icon" type="image/png" sizes="192x192" href={assetHref('favicon-192x192.png')} />
</svelte:head>

<a class="skip-link" href="#main">Skip to content</a>
<RouteLoading />
<Header />
<main id="main" class="container" tabindex="-1">
  {#key page.url.pathname}
    <div class="fly-in">
      {@render children()}
    </div>
  {/key}
</main>

<style>
  .skip-link {
    position: absolute;
    left: var(--space-4);
    top: -100px;
    z-index: 100;
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    padding: var(--space-2) var(--space-4);
    background: var(--surface-default);
    color: var(--text-primary);
    border: 2px solid var(--text-primary);
    border-radius: var(--radius-md);
    text-decoration: none;
    font-family: var(--font-mono);
    font-size: var(--text-sm);
  }

  .skip-link:focus {
    top: var(--space-4);
  }

  @media (prefers-reduced-motion: no-preference) {
    .fly-in {
      transition-property: opacity, transform;
      transition-duration: 500ms;
      transition-timing-function: var(--ease-ink);
      opacity: 1;
      transform: translateY(0);
      transition-delay: 80ms;

      @starting-style {
        opacity: 0;
        transform: translateY(18px) rotate(-0.2deg);
      }
    }
  }

  .container {
    max-width: var(--max-width);
    margin: 0 auto;
    padding: 0 var(--space-4) var(--space-16);
  }

  @media (max-width: 768px) {
    .container {
      padding: 0 calc(var(--space-4) / 2) var(--space-12);
    }
  }
</style>
