import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { AvatarComponent } from '../avatar/avatar.component';
import { ButtonComponent } from '../button/button.component';
import { BadgeComponent, type BadgeSeverity, type BadgeSize } from './badge.component';

const SEVERITIES: BadgeSeverity[] = ['primary', 'secondary', 'success', 'info', 'warn', 'danger'];

type BadgeArgs = {
  value: number | string | null;
  max: number;
  dot: boolean;
  showZero: boolean;
  severity: BadgeSeverity;
  size: BadgeSize;
  ariaLabel: string;
};

const meta: Meta<BadgeArgs> = {
  title: 'Display/Badge',
  component: BadgeComponent,
  decorators: [moduleMetadata({ imports: [BadgeComponent, ButtonComponent, AvatarComponent] })],
  parameters: {
    docs: {
      description: {
        component:
          'A counter or a dot pinned to the corner of its content. Give it an `ariaLabel` ("3 nouveaux messages"): screen readers read it instead of the bare number. For a counter inside a line of text, use `m-tag`.',
      },
    },
  },
  argTypes: {
    severity: { control: 'select', options: SEVERITIES },
    size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] },
  },
  args: { value: 3, max: 99, dot: false, showZero: false, severity: 'danger', size: 'md', ariaLabel: '3 nouvelles notifications' },
  render: (args) => ({
    props: args,
    template: `
      <m-badge [value]="value" [max]="max" [dot]="dot" [showZero]="showZero" [severity]="severity" [size]="size" [ariaLabel]="ariaLabel">
        <m-button severity="secondary" variant="outlined" iconOnly icon="mi mi-bell-1" ariaLabel="Notifications" />
      </m-badge>`,
  }),
};
export default meta;
type Story = StoryObj<BadgeArgs>;

export const Playground: Story = {};

/** Above `max`, the badge shows "99+". */
export const Max: Story = { args: { value: 240, ariaLabel: '240 messages non lus' } };

export const Dot: Story = { args: { dot: true, severity: 'success', ariaLabel: 'Nouveautés' } };

export const Severities: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    props: { severities: SEVERITIES },
    template: `
      <div style="display:flex;gap:24px">
        @for (severity of severities; track severity) {
          <m-badge [value]="5" [severity]="severity">
            <m-button severity="secondary" variant="outlined" iconOnly icon="mi mi-mail" [ariaLabel]="severity" />
          </m-badge>
        }
      </div>`,
  }),
};

/** On an avatar: `--m-badge-top` and `--m-badge-end` move it toward the circle. */
export const OnAvatar: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    template: `
      <div style="display:flex;gap:24px">
        <m-badge dot severity="success" ariaLabel="En ligne" style="--m-badge-top: 15%; --m-badge-end: 15%">
          <m-avatar name="Amira Ben Salah" />
        </m-badge>
        <m-badge [value]="2" ariaLabel="2 messages" style="--m-badge-top: 15%; --m-badge-end: 15%">
          <m-avatar name="Karim Haddad" size="lg" />
        </m-badge>
      </div>`,
  }),
};
