<!--
  The storyboard for the fall: one frozen frame per beat, rendered by the
  real stage at the beat's midpoint. If a frame stops reading, the fix
  belongs in the pose or the artwork it exposes, not in the story.
-->
<script module lang="ts">
  import { defineMeta } from '@storybook/sveltekit';
  import { expect, within } from 'storybook/test';

  import { BEATS, CINEMATIC_DURATION, beatById } from '../timeline';
  import CalligramStage from './CalligramStage.svelte';

  const { Story } = defineMeta({
    title: 'Gallery/Calligram Stage',
    component: CalligramStage,
    tags: ['autodocs'],
    argTypes: {
      paused: { control: 'boolean' },
      grain: { control: { type: 'range', min: 1, max: 4, step: 0.1 } },
      seekTime: { control: 'number' },
    },
    args: {
      paused: true,
      grain: 2,
    },
  });

  const midBeat = (id: (typeof BEATS)[number]['id']): number => {
    const beat = beatById(id);
    return (beat.startsAt + beat.endsAt) / 2;
  };

  const expectRendered = async (canvasElement: HTMLElement): Promise<void> => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('img')).toBeVisible();
    const deadline = Date.now() + 15000;
    while (Date.now() < deadline) {
      const element = canvasElement.querySelector('canvas');
      if (element && element.width > 0) return;
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
    throw new Error('calligram canvas never sized');
  };
</script>

<Story
  name="Beat 1 · The Slow Fall"
  args={{ seekTime: midBeat('fall') }}
  play={async ({ canvasElement }) => {
    await expectRendered(canvasElement);
  }}
/>

<Story
  name="Beat 2 · Too Dark to See"
  args={{ seekTime: midBeat('dark') }}
  play={async ({ canvasElement }) => {
    await expectRendered(canvasElement);
  }}
/>

<Story
  name="Beat 3 · Cupboards and Book-Shelves"
  args={{ seekTime: midBeat('sides') }}
  play={async ({ canvasElement }) => {
    await expectRendered(canvasElement);
  }}
/>

<Story
  name="Beat 4 · The Empty Jar"
  args={{ seekTime: beatById('jar').startsAt + 2.6 }}
  play={async ({ canvasElement }) => {
    await expectRendered(canvasElement);
  }}
/>

<Story
  name="Beat 5 · Great Disappointment"
  args={{ seekTime: CINEMATIC_DURATION - 1.6 }}
  play={async ({ canvasElement }) => {
    await expectRendered(canvasElement);
  }}
/>

<Story
  name="Playing"
  args={{ paused: false }}
  play={async ({ canvasElement }) => {
    await expectRendered(canvasElement);
  }}
/>
