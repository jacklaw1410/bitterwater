<script lang="ts">
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import { DropdownMenu } from 'bits-ui';

  import { loadPosts } from '#lib/blog.ts';

  /** The picker exists only while at least one post is published. */
  const enabled = loadPosts().length > 0;

  let sectionOpen = $state(false);
  const currentSection = $derived(page.route.id?.startsWith('/blog') ? 'Blog' : 'Home');
</script>

{#if enabled}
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
{/if}

<style>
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
</style>
