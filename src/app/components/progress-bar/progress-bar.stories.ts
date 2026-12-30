import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import {
  ProgressBarComponent,
  type ProgressBarSeverity,
  type ProgressBarSize,
} from './progress-bar.component';

const SEVERITIES: ProgressBarSeverity[] = ['primary', 'success', 'info', 'warn', 'danger'];

type ProgressBarArgs = {
  value: number;
  indeterminate: boolean;
  showValue: boolean;
  label: string;
  showLabel: boolean;
  severity: ProgressBarSeverity;
  size: ProgressBarSize;
};

const meta: Meta<ProgressBarArgs> = {
  title: 'Feedback/ProgressBar',
  component: ProgressBarComponent,
  decorators: [moduleMetadata({ imports: [ProgressBarComponent] })],
  parameters: {
    docs: {
      description: {
        component:
          'Progress of a task, from `min` to `max` (0 to 100). `indeterminate` while the end is unknown; it stops moving for people who reduce motion. `label` names it for screen readers.',
      },
    },
  },
  argTypes: {
    value: { control: { type: 'range', min: 0, max: 100 } },
    severity: { control: 'select', options: SEVERITIES },
    size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] },
  },
  args: {
    value: 45,
    indeterminate: false,
    showValue: true,
    label: 'Envoi de design.png',
    showLabel: true,
    severity: 'primary',
    size: 'md',
  },
  render: (args) => ({
    props: args,
    template: `
      <m-progress-bar style="max-width:420px" [value]="value" [indeterminate]="indeterminate" [showValue]="showValue"
        [label]="label" [showLabel]="showLabel" [severity]="severity" [size]="size" />`,
  }),
};
export default meta;
type Story = StoryObj<ProgressBarArgs>;

export const Playground: Story = {};
export const Indeterminate: Story = { args: { indeterminate: true, label: 'Chargement des commandes' } };
export const Bare: Story = { args: { showValue: false, showLabel: false, size: 'sm' } };

export const Severities: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    props: { severities: SEVERITIES },
    template: `
      <div style="display:flex;flex-direction:column;gap:16px;max-width:420px">
        @for (severity of severities; track severity; let i = $index) {
          <m-progress-bar [severity]="severity" [value]="20 + i * 18" showValue showLabel [label]="severity" />
        }
      </div>`,
  }),
};
