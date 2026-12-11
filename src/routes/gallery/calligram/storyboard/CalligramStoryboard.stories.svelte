<!--
  The storyboard the calligram was built from: six thumbnail panels drawn from
  the passage text before any typographic artwork. Starred panels are the hero
  frames carried into the film (see README.md in this folder).
-->
<script module lang="ts">
  import { defineMeta } from '@storybook/sveltekit';
  import { expect, within } from 'storybook/test';

  import panel1 from './panels/panel-1.webp';
  import panel2 from './panels/panel-2.webp';
  import panel3 from './panels/panel-3.webp';
  import panel4 from './panels/panel-4.webp';
  import panel5 from './panels/panel-5.webp';
  import panel6 from './panels/panel-6.webp';

  const { Story } = defineMeta({
    title: 'Gallery/Calligram Storyboard',
    tags: ['autodocs'],
  });

  const panels = [
    { src: panel1, caption: '1 ★ The fall — WS, slow push as the wall scrolls down' },
    { src: panel2, caption: '2 Too dark to see — MS, tilt down into the shaft, frame dims' },
    { src: panel3, caption: '3 ★ Cupboards and book-shelves — pan left to right' },
    { src: panel4, caption: '4 Maps and pictures on pegs — CU insert tracking right' },
    { src: panel5, caption: '5 ★ The jar, taken down — MS reach, grip, pull' },
    { src: panel6, caption: '6 ★ Great disappointment — CU, jar tilts, hold close' },
  ];
</script>

<Story
  name="Shot Sheet"
  play={async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getAllByRole('img')).toHaveLength(6);
    await expect(canvas.getByText(/The fall/)).toBeVisible();
  }}
>
  <div class="sheet">
    {#each panels as panel (panel.src)}
      <figure>
        <img src={panel.src} alt={panel.caption} />
        <figcaption>{panel.caption}</figcaption>
      </figure>
    {/each}
  </div>
</Story>

<style>
  .sheet {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(340px, 1fr));
    gap: var(--space-4);
    padding: var(--space-4);
  }

  figure {
    margin: 0;
  }

  img {
    display: block;
    width: 100%;
    height: auto;
    border: 1.5px solid var(--border-strong);
    border-radius: var(--radius-sm);
  }

  figcaption {
    margin-top: var(--space-2);
    font-family: var(--font-mono);
    font-size: var(--text-xs);
    color: var(--text-secondary);
  }
</style>
