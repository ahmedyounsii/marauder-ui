import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { SplitterComponent, SplitterPanelComponent } from './splitter.component';

type SplitterArgs = { layout: 'horizontal' | 'vertical'; sizes: number[] };

const box = 'display:grid;place-items:center;height:100%;color:var(--m-surface-500)';

const meta: Meta<SplitterArgs> = {
  title: 'Display/Splitter',
  component: SplitterComponent,
  subcomponents: { SplitterPanelComponent },
  decorators: [moduleMetadata({ imports: [SplitterComponent, SplitterPanelComponent] })],
  parameters: {
    docs: {
      description: {
        component:
          'Panels with separators to drag between them. `[(sizes)]` holds the size of each panel in percent; `minSize` on a panel keeps it from getting too small. Keyboard: Tab reaches a separator, the arrows move it by 5%, Home / End to the smallest size.',
      },
    },
  },
  argTypes: { layout: { control: 'inline-radio', options: ['horizontal', 'vertical'] } },
  args: { layout: 'horizontal', sizes: [30, 70] },
  render: (args) => ({
    props: args,
    template: `
      <m-splitter style="height:260px" [layout]="layout" [(sizes)]="sizes">
        <m-splitter-panel [minSize]="15"><div style="${box}">Dossiers</div></m-splitter-panel>
        <m-splitter-panel [minSize]="30"><div style="${box}">Fichiers</div></m-splitter-panel>
      </m-splitter>
      <p style="margin-top:8px;font-size:13px;color:var(--m-surface-500)">sizes: {{ sizes }}</p>`,
  }),
};
export default meta;
type Story = StoryObj<SplitterArgs>;

export const Playground: Story = {};
export const Vertical: Story = { args: { layout: 'vertical', sizes: [60, 40] } };

/** Three panels, and a splitter inside a panel. */
export const Nested: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    template: `
      <m-splitter style="height:320px">
        <m-splitter-panel [size]="20"><div style="${box}">Menu</div></m-splitter-panel>
        <m-splitter-panel [size]="55">
          <m-splitter layout="vertical" style="height:100%;border:none">
            <m-splitter-panel><div style="${box}">Éditeur</div></m-splitter-panel>
            <m-splitter-panel [size]="30"><div style="${box}">Console</div></m-splitter-panel>
          </m-splitter>
        </m-splitter-panel>
        <m-splitter-panel><div style="${box}">Aperçu</div></m-splitter-panel>
      </m-splitter>`,
  }),
};
