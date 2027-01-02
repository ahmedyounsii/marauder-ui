import { FormsModule } from '@angular/forms';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import type { TreeNode } from '../tree/tree.component';
import { TreeSelectComponent } from './tree-select.component';

const NODES: TreeNode[] = [
  {
    key: 'clothes',
    label: 'Clothes',
    icon: 'mi mi-folder-1',
    children: [
      { key: 'tshirts', label: 'T-shirts', icon: 'mi mi-bag-1' },
      { key: 'hoodies', label: 'Hoodies', icon: 'mi mi-bag-2' },
    ],
  },
  {
    key: 'accessories',
    label: 'Accessories',
    icon: 'mi mi-folder-1',
    children: [
      { key: 'cap', label: 'Cap', icon: 'mi mi-bag-3' },
      { key: 'totebag', label: 'Tote bag', icon: 'mi mi-bag-4' },
    ],
  },
  { key: 'mug', label: 'Mug', icon: 'mi mi-cup-1' },
];

type TreeSelectArgs = {
  model: unknown;
  selectionMode: 'single' | 'multiple' | 'checkbox';
  filter: boolean;
  showClear: boolean;
  disabled: boolean;
  invalid: boolean;
  fluid: boolean;
};

const meta: Meta<TreeSelectArgs> = {
  title: 'Forms/TreeSelect',
  component: TreeSelectComponent,
  decorators: [moduleMetadata({ imports: [FormsModule, TreeSelectComponent] })],
  parameters: {
    docs: {
      description: {
        component:
          'Field that picks in a tree. The value is the key of the node, or an array of keys with `multiple` and `checkbox`. The nodes are the ones of `m-tree`, and the look is the one of `m-select`, with its `--m-select-*` variables.',
      },
    },
  },
  argTypes: {
    selectionMode: { control: 'inline-radio', options: ['single', 'multiple', 'checkbox'] },
  },
  args: {
    model: null,
    selectionMode: 'single',
    filter: false,
    showClear: true,
    disabled: false,
    invalid: false,
    fluid: false,
  },
  render: (args) => ({
    props: { ...args, nodes: NODES },
    template: `
      <m-tree-select style="min-width:280px" ariaLabel="Category" placeholder="Choose a category" [nodes]="nodes"
        [selectionMode]="selectionMode" [filter]="filter" [showClear]="showClear" [disabled]="disabled"
        [invalid]="invalid" [fluid]="fluid" [(ngModel)]="model" />`,
  }),
};
export default meta;
type Story = StoryObj<TreeSelectArgs>;

export const Playground: Story = {};
export const WithFilter: Story = { args: { filter: true, model: 'cap' } };
export const Multiple: Story = { args: { selectionMode: 'multiple', model: ['hoodies', 'mug'] } };
/** A ticked parent stands for all its children in the field. */
export const Checkboxes: Story = {
  args: { selectionMode: 'checkbox', model: ['clothes', 'tshirts', 'hoodies', 'cap'] },
};
export const Disabled: Story = { args: { disabled: true, model: 'mug' } };
