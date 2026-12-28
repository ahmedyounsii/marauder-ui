import type { Meta, StoryObj } from '@storybook/angular-vite';
import { RatingStarsComponent, type RatingStarsSize } from './rating-stars.component';

type RatingArgs = {
  value: number;
  count: number | null;
  showValue: boolean;
  size: RatingStarsSize;
  editable: boolean;
  disabled: boolean;
};

const meta: Meta<RatingArgs> = {
  title: 'Forms/RatingStars',
  component: RatingStarsComponent,
  argTypes: {
    size: { control: 'inline-radio', options: ['xs', 'sm', 'md', 'lg'] },
    value: { control: { type: 'number', min: 0, max: 5, step: 0.1 } },
  },
  args: { value: 4.3, count: 12, showValue: true, size: 'md', editable: false, disabled: false },
  render: (args) => ({
    props: args,
    template: `
      <m-rating-stars [(value)]="value" [count]="count" [showValue]="showValue" [size]="size"
        [editable]="editable" [disabled]="disabled" />`,
  }),
};
export default meta;
type Story = StoryObj<RatingArgs>;

export const Playground: Story = {};
export const Editable: Story = { args: { editable: true, value: 3, size: 'lg' } };
export const NotRated: Story = { args: { value: 0, count: 0, showValue: false } };
