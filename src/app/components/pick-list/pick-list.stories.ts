import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { fn } from 'storybook/test';
import { AvatarComponent } from '../avatar/avatar.component';
import { PickListComponent, type PickListLayout } from './pick-list.component';

type Member = { id: number; name: string; job: string };

const MEMBERS: Member[] = [
  { id: 1, name: 'Asiya Javayant', job: 'Engineer' },
  { id: 2, name: 'Elwin Sharvill', job: 'Engineer' },
  { id: 3, name: 'Onyama Limba', job: 'Product Manager' },
  { id: 4, name: 'Bernardo Dominic', job: 'Designer' },
  { id: 5, name: 'Anna Fali', job: 'Engineer' },
  { id: 6, name: 'Ivan Magalhaes', job: 'Designer' },
  { id: 7, name: 'Amy Elsner', job: 'Marketing' },
  { id: 8, name: 'Xuxue Feng', job: 'Product Manager' },
];

type PickListArgs = {
  source: readonly unknown[];
  target: readonly unknown[];
  sourceTitle: string;
  targetTitle: string;
  sourceEmpty: string;
  targetEmpty: string;
  dropLabel: string;
  layout: PickListLayout;
  disabled: boolean;
  selection: readonly unknown[];
  moved: unknown;
};

const INPUTS = `[(source)]="source" [(target)]="target" [(selection)]="selection"
  [sourceTitle]="sourceTitle" [targetTitle]="targetTitle"
  [sourceEmpty]="sourceEmpty" [targetEmpty]="targetEmpty" [dropLabel]="dropLabel"
  [layout]="layout" [disabled]="disabled" (moved)="moved($event)"`;

const meta: Meta<PickListArgs> = {
  title: 'Display/PickList',
  component: PickListComponent,
  decorators: [moduleMetadata({ imports: [PickListComponent, AvatarComponent] })],
  parameters: {
    docs: {
      description: {
        component:
          'Two lists, to pick items from one into the other. Drag them, or select them (Ctrl and Shift for several) and use the buttons. A copy of the item, of the same size, follows the pointer, and a placeholder shows where it drops. Escape cancels.',
      },
    },
  },
  argTypes: { layout: { control: 'inline-radio', options: ['vertical', 'horizontal'] } },
  args: {
    source: MEMBERS,
    target: [],
    sourceTitle: 'Available Members',
    targetTitle: 'Team Members',
    sourceEmpty: 'Everybody is in the team',
    targetEmpty: 'Drag members here',
    dropLabel: 'Drop here',
    layout: 'vertical',
    disabled: false,
    selection: [],
    moved: fn(),
  },
  render: (args) => ({
    props: args,
    template: `<m-pick-list ${INPUTS}>
      <ng-template #item let-member>
        <span style="display: flex" aria-hidden="true"><m-avatar size="sm" [name]="member.name" /></span>
        <div style="line-height: 1.3">
          <div style="font-weight: 500">{{ member.name }}</div>
          <div style="font-size: 12px; color: var(--m-surface-600)">{{ member.job }}</div>
        </div>
      </ng-template>
    </m-pick-list>`,
  }),
};
export default meta;
type Story = StoryObj<PickListArgs>;

export const Playground: Story = {};

/** `layout="horizontal"`: the lists are side by side. */
export const Horizontal: Story = {
  args: { layout: 'horizontal', source: MEMBERS.slice(0, 5), target: MEMBERS.slice(5) },
};

/** Without a template, an item shows its `itemLabel` field (`name` by default), or itself when it is a text. */
export const Texts: Story = {
  args: {
    source: ['Name', 'Price', 'Category', 'Stock'],
    target: ['Reference', 'Status'],
    sourceTitle: 'Hidden columns',
    targetTitle: 'Shown columns',
    sourceEmpty: 'Drag columns here',
    targetEmpty: 'Drag columns here',
    layout: 'horizontal',
  },
  render: (args) => ({ props: args, template: `<m-pick-list ${INPUTS} />` }),
};

/** The dragged item takes the other selected ones of its list with it. */
export const Selection: Story = { args: { selection: [2, 3] } };

export const Disabled: Story = {
  args: { disabled: true, source: MEMBERS.slice(0, 4), target: MEMBERS.slice(4, 6) },
};
