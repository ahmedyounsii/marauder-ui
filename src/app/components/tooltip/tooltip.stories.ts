import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { ButtonComponent } from '../button/button.component';
import { TooltipDirective, type TooltipPosition } from './tooltip.component';

const POSITIONS: TooltipPosition[] = ['top', 'right', 'bottom', 'left'];

type TooltipArgs = { text: string; position: TooltipPosition; delay: number; off: boolean };

const meta: Meta<TooltipArgs> = {
  title: 'Overlays/Tooltip',
  decorators: [moduleMetadata({ imports: [ButtonComponent, TooltipDirective] })],
  parameters: {
    docs: {
      description: {
        component:
          'Short help on any element: `mTooltip="..."`. It shows when the mouse is over it, or when the keyboard focuses it.',
      },
    },
  },
  argTypes: { position: { control: 'inline-radio', options: POSITIONS } },
  args: { text: 'Ajouter au panier', position: 'top', delay: 300, off: false },
  render: (args) => ({
    props: args,
    template: `
      <div style="display:flex;justify-content:center;padding:60px">
        <m-button [mTooltip]="text" [tooltipPosition]="position" [tooltipDelay]="delay"
          [tooltipDisabled]="off">Survolez-moi</m-button>
      </div>`,
  }),
};
export default meta;
type Story = StoryObj<TooltipArgs>;

export const Playground: Story = {};

export const Positions: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    props: { positions: POSITIONS },
    template: `
      <div style="display:flex;justify-content:center;flex-wrap:wrap;gap:40px 170px;padding:60px 160px">
        @for (position of positions; track position) {
          <m-button severity="secondary" [mTooltip]="'tooltipPosition=' + position" [tooltipPosition]="position"
            tooltipDelay="0">{{ position }}</m-button>
        }
      </div>`,
  }),
};

/** On buttons that only have an icon. */
export const IconButtons: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    template: `
      <div style="display:flex;gap:8px;padding:60px">
        <m-button severity="secondary" variant="text" iconOnly icon="mi mi-edit-1" ariaLabel="Modifier" mTooltip="Modifier" />
        <m-button severity="danger" variant="text" iconOnly icon="mi mi-trash-1" ariaLabel="Supprimer" mTooltip="Supprimer" />
      </div>`,
  }),
};

/** A template, for more than text. No link or button in it: it can't be reached with the keyboard. */
export const WithTemplate: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    template: `
      <div style="padding:80px 120px">
        <m-button severity="secondary" [mTooltip]="help" tooltipPosition="right">Livraison</m-button>
        <ng-template #help>
          <strong>2 à 4 jours</strong><br />
          Partout en Tunisie, même le samedi.
        </ng-template>
      </div>`,
  }),
};
