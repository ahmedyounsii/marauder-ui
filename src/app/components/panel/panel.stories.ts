import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { ButtonComponent } from '../button/button.component';
import { TagComponent } from '../tag/tag.component';
import type { IconSeverity } from '../icon/icon.component';
import { PanelComponent } from './panel.component';

const COLORS: IconSeverity[] = ['primary', 'secondary', 'success', 'info', 'warn', 'danger'];

type PanelArgs = {
  label: string;
  desc: string;
  icon: string;
  iconColor: IconSeverity;
  collapsible: boolean;
  collapsed: boolean;
  headingLevel: number;
};

const meta: Meta<PanelArgs> = {
  title: 'Display/Panel',
  component: PanelComponent,
  decorators: [moduleMetadata({ imports: [PanelComponent, ButtonComponent, TagComponent] })],
  argTypes: { iconColor: { control: 'select', options: COLORS } },
  args: {
    label: 'Delivery',
    desc: 'Address and delivery time of your order',
    icon: 'mi mi-delivery',
    iconColor: 'primary',
    collapsible: false,
    collapsed: false,
    headingLevel: 3,
  },
  render: (args) => ({
    props: args,
    template: `
      <m-panel [label]="label" [desc]="desc" [icon]="icon" [iconColor]="iconColor" [collapsible]="collapsible" [(collapsed)]="collapsed"
        [headingLevel]="headingLevel">
        Delivery takes 2 to 4 days, anywhere in Tunisia.
      </m-panel>`,
  }),
};
export default meta;
type Story = StoryObj<PanelArgs>;

export const Playground: Story = {};

/** A click anywhere on the header hides or shows the content. */
export const Collapsible: Story = { args: { collapsible: true } };

export const Collapsed: Story = { args: { collapsible: true, collapsed: true } };

export const LabelOnly: Story = { args: { desc: '', icon: '' } };

export const IconColors: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    props: { colors: COLORS },
    template: `
      <div style="display:grid;gap:12px">
        @for (color of colors; track color) {
          <m-panel [label]="color" icon="mi mi-delivery" [iconColor]="color" collapsible collapsed>
            Delivery takes 2 to 4 days, anywhere in Tunisia.
          </m-panel>
        }
      </div>`,
  }),
};

/** Without label, icon, description or template, there is no header. */
export const WithoutHeader: Story = { args: { label: '', desc: '', icon: '' } };

/** `<ng-template #header>` replaces the icon, label and description. It can hold buttons. */
export const CustomHeader: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    template: `
      <m-panel collapsible>
        <ng-template #header let-collapsed>
          <div style="display:flex;flex-wrap:wrap;align-items:center;gap:10px">
            <strong style="font-size:14px">Order ORD-1042</strong>
            <m-tag display="dot" variant="warning">Pending</m-tag>
            @if (!collapsed) {
              <m-button size="xs" severity="secondary" variant="outlined" icon="mi mi-edit-1" style="margin-left:auto">Edit</m-button>
            }
          </div>
        </ng-template>
        2 vintage T-shirts, size M.
      </m-panel>`,
  }),
};
