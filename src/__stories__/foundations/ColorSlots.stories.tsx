import type { Meta, StoryObj } from '@storybook/react-vite';
import { ColorSlots } from './ColorSlots';

const meta = {
  title: 'Foundations/Color slots',
  component: ColorSlots,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof ColorSlots>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Overview: Story = {};
