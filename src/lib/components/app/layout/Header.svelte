<script lang="ts">
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import { DropdownMenu } from 'bits-ui';

  import favicon from '#lib/assets/favicon.svg';
  import { theme, toggleTheme } from '#lib/theme.ts';

  let sectionOpen = $state(false);
  const currentSection = $derived(page.route.id?.startsWith('/blog') ? 'Blog' : 'Home');
</script>

<header class="header">
  <div class="nav-container" data-sveltekit-preload-code="viewport">
    <a href={resolve('/')} class="logo" aria-label="Bitter Water, home">
      <img src={favicon} alt="" width="34" height="34" />
      <span>Bitter Water</span>
    </a>
    <div class="actions">
      <DropdownMenu.Root bind:open={sectionOpen}>
        <DropdownMenu.Trigger class="section-trigger" aria-label="Switch section">
          <span>{currentSection}</span>
          <svg
            class="section-chevron"
            class:open={sectionOpen}
            viewBox="0 0 24 24"
            width="14"
            height="14"
            aria-hidden="true"
          >
            <path
              d="M5 9l7 7 7-7"
              fill="none"
              stroke="currentColor"
              stroke-width="2.4"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content class="section-content" side="bottom" align="end" sideOffset={8}>
            <DropdownMenu.Item
              class="section-item"
              onSelect={() => {
                void goto(resolve('/'));
              }}
            >
              <span>Home</span>
              {#if currentSection === 'Home'}
                <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
                  <path
                    d="M4 12.5l5 5L20 6.5"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2.4"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                </svg>
              {/if}
            </DropdownMenu.Item>
            <DropdownMenu.Item
              class="section-item"
              onSelect={() => {
                void goto(resolve('/blog'));
              }}
            >
              <span>Blog</span>
              {#if currentSection === 'Blog'}
                <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
                  <path
                    d="M4 12.5l5 5L20 6.5"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2.4"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                </svg>
              {/if}
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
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

  :global(.section-trigger) {
    align-items: center;
    background: none;
    border: 0;
    border-radius: var(--radius-full);
    color: var(--text-primary);
    cursor: pointer;
    display: inline-flex;
    font-family: var(--font-mono);
    font-size: var(--text-sm);
    gap: var(--space-1);
    min-height: 44px;
    padding: var(--space-0) var(--space-3);
    transition:
      transform var(--duration-fast) var(--ease-out-bounce),
      background-color var(--duration-fast) var(--ease-in-out);
  }

  :global(.section-trigger:hover) {
    background: var(--action-ghost-hover);
  }

  :global(.section-trigger:active) {
    transform: scale(0.98);
  }

  .section-chevron {
    transition: transform var(--duration-fast) var(--ease-in-out);
  }

  .section-chevron.open {
    transform: rotate(180deg);
  }

  :global(.section-content) {
    background: var(--surface-default);
    border: var(--stroke-thin) solid var(--border-default);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-lg);
    min-width: calc(var(--space-16) + var(--space-12));
    padding: var(--space-1);
    z-index: var(--z-dropdown);
  }

  :global(.section-item) {
    align-items: center;
    border-radius: var(--radius-md);
    color: var(--text-primary);
    cursor: pointer;
    display: flex;
    font-family: var(--font-mono);
    font-size: var(--text-sm);
    gap: var(--space-2);
    justify-content: space-between;
    min-height: 44px;
    outline: none;
    padding: var(--space-0) var(--space-3);
  }

  :global(.section-item[data-highlighted]) {
    background: var(--surface-raised);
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
