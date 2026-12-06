<script lang="ts">
  import type { Particle } from '../utils';

  let { particles }: { particles: Particle[] } = $props();

  const xbar = $derived(particles.reduce((acc, cur) => acc + cur.x, 0) / particles.length);
  const ybar = $derived(particles.reduce((acc, cur) => acc + cur.y, 0) / particles.length);
  const vxbar = $derived(particles.reduce((acc, cur) => acc + cur.vx, 0) / particles.length);
  const vybar = $derived(particles.reduce((acc, cur) => acc + cur.vy, 0) / particles.length);
  const vbar = $derived(
    particles.reduce((acc, cur) => acc + Math.sqrt(cur.vx ** 2 + cur.vy ** 2), 0) /
      particles.length,
  );
</script>

{#if particles.length > 0}
  <div class="container" role="group" aria-label="Statistics">
    <table aria-label="Particle statistics">
      <thead>
        <tr class="groups">
          <th colspan="2" scope="colgroup">Position</th>
          <th colspan="3" scope="colgroup">Velocity</th>
        </tr>
        <tr>
          <th scope="col">x̄</th>
          <th scope="col">ȳ</th>
          <th scope="col">v̄<sub>x</sub></th>
          <th scope="col">v̄<sub>y</sub></th>
          <th scope="col">v̄</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td class="value"><code>{xbar.toFixed(4)}</code></td>
          <td class="value"><code>{ybar.toFixed(4)}</code></td>
          <td class="value"><code>{vxbar.toFixed(4)}</code></td>
          <td class="value"><code>{vybar.toFixed(4)}</code></td>
          <td class="value"><code>{vbar.toFixed(4)}</code></td>
        </tr>
      </tbody>
    </table>
  </div>
{:else}
  <p>No particles to display statistics.</p>
{/if}

<style>
  .container {
    margin-bottom: 1rem;
    overflow-x: auto;
  }

  table {
    width: 100%;
    border-collapse: collapse;
  }

  th {
    text-align: center;
    white-space: nowrap;
  }

  .groups th {
    color: var(--text-secondary);
    font-size: var(--text-xs);
    text-transform: uppercase;
    letter-spacing: 0.06em;
  }

  th[scope='col'] {
    font-size: var(--text-sm);
    font-weight: var(--font-medium);
  }

  sub {
    font-size: 0.7em;
  }

  td.value {
    padding: var(--space-2) var(--space-3);
    text-align: center;
  }

  code {
    font-size: var(--text-xs);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  @media (max-width: 600px) {
    th,
    td.value {
      padding-inline: var(--space-1);
    }
  }

  @media (max-width: 360px) {
    th,
    td.value {
      padding-inline: 0;
    }

    code {
      font-size: 0.6em;
    }
  }
</style>
