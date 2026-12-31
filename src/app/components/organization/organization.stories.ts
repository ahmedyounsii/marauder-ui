import { signal } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { fn } from 'storybook/test';
import { TagComponent } from '../tag/tag.component';
import {
  OrganizationComponent,
  type OrganizationKey,
  type OrganizationNode,
} from './organization.component';

const NODES: OrganizationNode[] = [
  {
    key: 'amy',
    name: 'Amy Elsner',
    title: 'Founder & CEO',
    children: [
      {
        key: 'asiya',
        name: 'Asiya Javayant',
        title: 'Product Lead',
        children: [
          { key: 'anna', name: 'Anna Fali', title: 'Product Designer' },
          { key: 'bernardo', name: 'Bernardo Dominic', title: 'Product Manager' },
        ],
      },
      {
        key: 'onyama',
        name: 'Onyama Limba',
        title: 'Engineering Lead',
        children: [
          { key: 'elwin', name: 'Elwin Sharvill', title: 'Frontend Engineer' },
          { key: 'ivan', name: 'Ivan Magalhaes', title: 'Backend Engineer' },
        ],
      },
    ],
  },
];

type OrganizationArgs = {
  nodes: OrganizationNode[];
  collapsedKeys: OrganizationKey[];
  selectable: boolean;
  selection: OrganizationKey[];
  expand: unknown;
  collapse: unknown;
};

const meta: Meta<OrganizationArgs> = {
  title: 'Display/Organization',
  component: OrganizationComponent,
  decorators: [moduleMetadata({ imports: [OrganizationComponent, TagComponent] })],
  parameters: {
    docs: {
      description: {
        component:
          'Organization chart, from a tree of `[nodes]`, with avatars or icons. The button of a card hides or shows the ones under it: `[(collapsedKeys)]` holds the closed ones. It scrolls when it is wider than its place.',
      },
    },
  },
  args: {
    nodes: NODES,
    collapsedKeys: [],
    selectable: false,
    selection: [],
    expand: fn(),
    collapse: fn(),
  },
  render: (args) => ({
    props: args,
    template: `<m-organization [nodes]="nodes" [(collapsedKeys)]="collapsedKeys"
      [selectable]="selectable" [(selection)]="selection"
      (expand)="expand($event)" (collapse)="collapse($event)" />`,
  }),
};
export default meta;
type Story = StoryObj<OrganizationArgs>;

export const Playground: Story = {};

export const Collapsed: Story = { args: { collapsedKeys: ['asiya'] } };

/** `selectable`: a click on a card selects it with everybody under it, another one unselects them. `[(selection)]` holds their keys. */
export const Selection: Story = { args: { selectable: true, selection: ['asiya'] } };

/** With an `icon`, a node shows an `m-icon` instead of the avatar. Its color is a `severity`, or any CSS `color`. */
export const Icons: Story = {
  args: {
    nodes: [
      {
        key: 'company',
        name: 'Marauder',
        title: 'Head office',
        icon: 'mi mi-buildings-1',
        children: [
          {
            key: 'product',
            name: 'Product',
            title: 'Roadmap and research',
            icon: 'mi mi-box-1',
            severity: 'info',
            children: [
              {
                key: 'design',
                name: 'Design',
                title: 'Interfaces and brand',
                icon: 'mi mi-paint-roller',
                color: '#d946ef',
              },
              {
                key: 'code',
                name: 'Engineering',
                title: 'Web and mobile apps',
                icon: 'mi mi-code-1',
                severity: 'secondary',
              },
            ],
          },
          {
            key: 'sales',
            name: 'Sales',
            title: 'Shops and partners',
            icon: 'mi mi-cart-1',
            severity: 'success',
          },
          {
            key: 'support',
            name: 'Support',
            title: 'Help for customers',
            icon: 'mi mi-headphones-1',
            severity: 'warn',
          },
        ],
      },
    ],
  },
};

/** `leaf: false` without `children`: the first click on the button calls `(loadChildren)`, and it spins until they are in `[nodes]`. An empty list removes the button. If the request fails, take the key out of `[(loadingKeys)]`. */
export const Lazy: Story = {
  parameters: { controls: { disable: true } },
  render: () => {
    const nodes = signal<OrganizationNode[]>([
      { key: 'amy', name: 'Amy Elsner', title: 'Founder & CEO', leaf: false },
    ]);
    const teams: Record<OrganizationKey, OrganizationNode[]> = {
      amy: [
        { key: 'asiya', name: 'Asiya Javayant', title: 'Product Lead', leaf: false },
        { key: 'onyama', name: 'Onyama Limba', title: 'Engineering Lead', leaf: false },
      ],
      asiya: [
        { key: 'anna', name: 'Anna Fali', title: 'Product Designer' },
        { key: 'bernardo', name: 'Bernardo Dominic', title: 'Product Manager' },
      ],
    };
    const withTeam = (
      list: readonly OrganizationNode[],
      key: OrganizationKey,
    ): OrganizationNode[] =>
      list.map((node) =>
        node.key === key
          ? { ...node, children: teams[key] ?? [] }
          : { ...node, children: node.children && withTeam(node.children, key) },
      );
    return {
      props: {
        nodes,
        load: ({ key }: OrganizationNode) =>
          setTimeout(() => nodes.update((list) => withTeam(list, key)), 800),
      },
      template: `<m-organization [nodes]="nodes()" (loadChildren)="load($event)" />`,
    };
  },
};

/** `<ng-template #node let-node>` replaces the content of the cards. */
export const CustomCards: Story = {
  render: (args) => ({
    props: args,
    template: `
      <m-organization [nodes]="nodes" [(collapsedKeys)]="collapsedKeys">
        <ng-template #node let-node>
          <div style="display:grid;justify-items:center;gap:6px;white-space:nowrap">
            <strong>{{ node.name }}</strong>
            <m-tag size="xs">{{ node.title }}</m-tag>
          </div>
        </ng-template>
      </m-organization>`,
  }),
};
