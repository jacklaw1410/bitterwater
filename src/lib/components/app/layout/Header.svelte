<script lang="ts">
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { page } from '$app/state';

  import favicon from '#lib/assets/favicon.svg';
  import DropdownSelect from '#lib/components/ui/dropdown/DropdownSelect.svelte';
  import { loadPosts } from '#lib/blog.ts';
  import { theme, toggleTheme } from '#lib/theme.ts';

  /** The section picker exists only while at least one post is published. */
  const blogEnabled = loadPosts().length > 0;
  const currentSection = $derived(page.route.id?.startsWith('/blog') ? 'blog' : 'home');
  const selectSection = (value: string) => {
    void goto(resolve(value === 'blog' ? '/blog' : '/'));
  };
</script>

<header class="header">
  <div class="nav-container" data-sveltekit-preload-code="viewport">
    <a href={resolve('/')} class="logo" aria-label="Bitter Water, home">
      <img src={favicon} alt="" width="34" height="34" />
      <span>Bitter Water</span>
    </a>
    <div class="actions">
      {#if blogEnabled}
        <DropdownSelect
          options={[
            { value: 'home', label: 'Home' },
            { value: 'blog', label: 'Blog' },
          ]}
          value={currentSection}
          ariaLabel="Switch section"
          onchange={selectSection}
        />
      {/if}
      <button
      class="theme-toggle"
      aria-label={$theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
      title={$theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
      onclick={toggleTheme}
    >
      {#if $theme === 'dark'}
        <svg viewBox="0 0 40 40" width="28" height="28" aria-hidden="true">
          <path
            d="M27 6a15 15 0 1 0 8 25A13 13 0 0 1 27 6Z"
            fill="var(--marker-soft)"
            stroke="currentColor"
            stroke-width="2.4"
            stroke-linejoin="round"
          />
          <path d="M31 8l1 4M35 11l-3 2" stroke="currentColor" stroke-width="2" />
        </svg>
      {:else}
        <svg viewBox="0 0 40 40" width="28" height="28" aria-hidden="true">
          <circle
            cx="20"
            cy="20"
            r="7.5"
            fill="var(--marker)"
            stroke="currentColor"
            stroke-width="2.2"
          />
          <path
            d="M20 4v4M20 32v4M4 20h4M32 20h4M8.5 8.5l3 3M28.5 28.5l3 3M31.5 8.5l-3 3M11.5 28.5l-3 3"
            stroke="currentColor"
            stroke-width="2.2"
            stroke-linecap="round"
          />
        </svg>
      {/if}
      </button>
    </div>
  </div>
  <svg class="header-rule" viewBox="0 0 1200 10" preserveAspectRatio="none" aria-hidden="true">
    <path
      d="M0 5c60-3 110 3 170 1s110-4 170 0 110 3 170 0 110-4 170 0 110 3 170 0 110-4 170 0 110 3 180 0"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
    />
  </svg>
</header>

<style>
  .header {
    padding-top: var(--space-2);
  }

  .nav-container {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-6);
    min-height: 48px;
    padding-bottom: var(--space-2);
  }

  .logo {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    min-height: 44px;
    color: var(--text-primary);
    text-decoration: none;
    font-size: var(--text-2xl);
    line-height: 1;
    transform: rotate(-0.6deg);
  }

  .logo img {
    filter: drop-shadow(0 2px 0 rgb(16 35 61 / 0.12));
  }

  .logo span {
    text-decoration: underline;
    text-decoration-style: wavy;
    text-decoration-color: var(--wash);
    text-decoration-thickness: 3px;
    text-underline-offset: 0.18em;
  }

  .logo:hover span,
  .logo:focus-visible span {
    text-decoration-color: var(--marker);
  }

  .actions {
    align-items: center;
    display: flex;
    gap: var(--space-2);
  }

  .theme-toggle {
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    padding: 0;
    border: 0;
    background: none;
    color: var(--text-primary);
    cursor: pointer;
    border-radius: var(--radius-full);
    transition:
      transform var(--duration-fast) var(--ease-out-bounce),
      background-color var(--duration-fast) var(--ease-in-out);
  }

  .theme-toggle:hover {
    transform: rotate(-10deg) scale(1.04);
    background: var(--action-ghost-hover);
  }

  .header-rule {
    width: 100%;
    height: 10px;
    color: var(--border-default);
    opacity: 0.8;
    display: block;
  }

  @media (max-width: 560px) {
    .nav-container {
      gap: var(--space-3);
    }

    .logo {
      font-size: var(--text-xl);
    }
  }
</style>
