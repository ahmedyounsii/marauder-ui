import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { SkeletonComponent } from './skeleton.component';

const meta: Meta<SkeletonComponent> = {
  title: 'Feedback/Skeleton',
  component: SkeletonComponent,
  decorators: [moduleMetadata({ imports: [SkeletonComponent] })],
  argTypes: { shape: { control: 'inline-radio', options: ['rectangle', 'circle'] } },
  args: { width: '240px', height: '1rem', shape: 'rectangle' },
};
export default meta;
type Story = StoryObj<SkeletonComponent>;

export const Playground: Story = {};
export const Circle: Story = { args: { shape: 'circle', size: '64px' } };

export const Card: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    template: `
      <div style="display:grid;gap:10px;width:220px">
        <m-skeleton height="220px" />
        <m-skeleton width="70%" />
        <m-skeleton width="40%" />
      </div>`,
  }),
};
