<script lang="ts">
  import Typography from "#lib/components/ui/typography/Typography.svelte";

  interface Props {
    badge: number;
    heading: string;
    description: string;
    id?: string;
    isFinal?: boolean;
    children?: import("svelte").Snippet;
  }

  let { badge, heading, description, id, children }: Props = $props();

  const headingId = $derived(`stage-${heading.toLowerCase().replace(/\s+/g, "-")}-heading`);
</script>

<section {id} class="stage" aria-labelledby={headingId}>
  <header class="stage-header">
    <div class="stage-badge" aria-hidden="true">{badge}</div>
    <div>
      <Typography variant="h2" id={headingId}>{heading}</Typography>
      <Typography variant="muted">{description}</Typography>
    </div>
  </header>
  {@render children?.()}
</section>

<style>
  .stage {
    padding-block: var(--space-2);
    width: 100%;
    box-sizing: border-box;
    display: grid;
    grid-gap: var(--space-5);
  }

  .stage-header {
    margin: var(--space-0);
    display: flex;
    align-items: center;
    gap: var(--space-3);
  }

  .stage-badge {
    background: var(--brand-100);
    color: var(--brand-700);
    font-family: var(--font-mono);
    font-weight: var(--font-bold);
    width: 2rem;
    height: 2rem;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: var(--radius-full);
    font-size: var(--text-sm);
    flex-shrink: 0;
  }

  @media (max-width: 640px) {
    .stage-header :global(h2) {
      font-size: var(--text-xl);
      margin-top: 0;
    }
  }
</style>
