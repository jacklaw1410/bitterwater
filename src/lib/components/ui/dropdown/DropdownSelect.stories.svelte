<script module lang="ts">
  import { defineMeta } from '@storybook/sveltekit';
  import { expect, fn, userEvent, within } from 'storybook/test';

  import DropdownSelect from './DropdownSelect.svelte';

  const { Story } = defineMeta({
    title: 'UI/DropdownSelect',
    component: DropdownSelect,
    tags: ['autodocs'],
    args: {
      options: [
        { value: 'home', label: 'Home' },
        { value: 'blog', label: 'Blog' },
      ],
      value: 'home',
      ariaLabel: 'Switch section',
      onchange: fn(),
    },
  });
</script>

<Story
  name="DropdownSelect"
  play={async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);

    const trigger = canvas.getByRole('button', { name: 'Switch section' });
    await expect(trigger).toBeVisible();
    await expect(trigger).toHaveTextContent('Home');

    await userEvent.click(trigger);

    const blogItem = await within(document.body).findByRole('menuitem', { name: 'Blog' });
    await expect(blogItem).toBeVisible();

    await userEvent.click(blogItem);
    await expect(args.onchange).toHaveBeenCalledWith('blog');
  }}
/>
