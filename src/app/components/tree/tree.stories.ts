import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { fn } from 'storybook/test';
import { TagComponent } from '../tag/tag.component';
import { TreeComponent, type TreeKey, type TreeNode, type TreeSelectionMode } from './tree.component';

const folder = { icon: 'mi mi-folder-1', expandedIcon: 'mi mi-folder-open' };
const NODES: TreeNode[] = [
  {
    key: 'clothes', label: 'Vêtements', ...folder,
    children: [
      { key: 'tshirts', label: 'T-shirts', ...folder, children: [
        { key: 'tshirt-white', label: 'T-shirt blanc', icon: 'mi mi-bag-1' },
        { key: 'tshirt-black', label: 'T-shirt noir', icon: 'mi mi-bag-1' },
      ] },
      { key: 'hoodies', label: 'Sweats', ...folder, children: [
        { key: 'hoodie-bio', label: 'Sweat à capuche bio', icon: 'mi mi-bag-2' },
        { key: 'hoodie-zip', label: 'Sweat zippé', icon: 'mi mi-bag-2', disabled: true },
      ] },
    ],
  },
  {
    key: 'accessories', label: 'Accessoires', ...folder,
    children: [
      { key: 'cap', label: 'Casquette', icon: 'mi mi-bag-3' },
      { key: 'totebag', label: 'Tote bag', icon: 'mi mi-bag-4' },
    ],
  },
  { key: 'mug', label: 'Mug', icon: 'mi mi-cup-1' },
];

type TreeArgs = {
  selectionMode: TreeSelectionMode;
  selection: TreeKey[];
  expandedKeys: TreeKey[];
  nodeSelect: () => void;
};

const meta: Meta<TreeArgs> = {
  title: 'Display/Tree',
  component: TreeComponent,
  decorators: [moduleMetadata({ imports: [TreeComponent, TagComponent] })],
  parameters: {
    docs: {
      description: {
        component:
          'Nested items. `[(expandedKeys)]` holds the open nodes, `[(selection)]` the selected ones, by key. `selectionMode`: single, multiple (Ctrl / Shift click), or checkbox (a parent ticks its children). Keyboard: up / down, right opens, left closes or goes to the parent, Home / End, Enter or Space selects, `*` opens the siblings, letters jump.',
      },
    },
  },
  argTypes: { selectionMode: { control: 'inline-radio', options: ['none', 'single', 'multiple', 'checkbox'] } },
  args: { selectionMode: 'single', selection: [], expandedKeys: ['clothes'], nodeSelect: fn() as never },
  render: (args) => ({
    props: { ...args, nodes: NODES },
    template: `
      <m-tree style="max-width:320px" ariaLabel="Catalogue" [nodes]="nodes" [selectionMode]="selectionMode"
        [(selection)]="selection" [(expandedKeys)]="expandedKeys" (nodeSelect)="nodeSelect()" />
      <p style="margin-top:8px;font-size:13px;color:var(--m-surface-500)">selection: {{ selection }}</p>`,
  }),
};
export default meta;
type Story = StoryObj<TreeArgs>;

export const Playground: Story = {};
export const Checkbox: Story = { args: { selectionMode: 'checkbox', selection: ['tshirt-white'], expandedKeys: ['clothes', 'tshirts'] } };
export const Multiple: Story = { args: { selectionMode: 'multiple' } };

/** Children loaded when a node opens, as from a server. */
export const Lazy: Story = {
  parameters: { controls: { disable: true } },
  render: () => {
    const nodes: TreeNode[] = [
      { key: 'a', label: 'Commandes 2025', ...folder, leaf: false },
      { key: 'b', label: 'Commandes 2026', ...folder, leaf: false },
    ];
    return {
      props: {
        nodes,
        expandedKeys: [] as TreeKey[],
        load(node: TreeNode) {
          if (node.children) return;
          setTimeout(() => {
            node.children = [1, 2, 3].map((i) => ({ key: `${node.key}-${i}`, label: `CMD-${i}`, icon: 'mi mi-file-1' }));
            this['nodes'] = [...this['nodes']];
          }, 600);
        },
      },
      template: `<m-tree style="max-width:320px" ariaLabel="Archives" [nodes]="nodes" [(expandedKeys)]="expandedKeys" (expand)="load($event)" />`,
    };
  },
};

export const CustomNode: Story = {
  args: { selectionMode: 'none', expandedKeys: ['clothes', 'hoodies'] },
  render: (args) => ({
    props: { ...args, nodes: NODES },
    template: `
      <m-tree style="max-width:360px" ariaLabel="Catalogue" [nodes]="nodes" [(expandedKeys)]="expandedKeys">
        <ng-template #node let-node>
          <i [class]="node.icon" aria-hidden="true"></i>
          <span style="flex:1">{{ node.label }}</span>
          @if (node.children) { <m-tag size="xs">{{ node.children.length }}</m-tag> }
        </ng-template>
      </m-tree>`,
  }),
};
