import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { ButtonComponent } from '../button/button.component';
import { InputComponent } from '../input/input.component';
import { StepComponent, StepperComponent } from './stepper.component';

type StepperArgs = { value: number; linear: boolean; orientation: 'horizontal' | 'vertical' };

const STEPS = `
  <m-step label="Panier" description="3 articles">
    <p style="margin:0">Vérifiez les articles de votre panier.</p>
    <div stepActions>
      <m-button (click)="stepper.next()">Continuer</m-button>
    </div>
  </m-step>
  <m-step label="Livraison" description="Adresse et délais">
    <m-input placeholder="Adresse" ariaLabel="Adresse" fluid />
    <div stepActions>
      <m-button severity="secondary" variant="outlined" (click)="stepper.previous()">Retour</m-button>
      <m-button (click)="stepper.next()">Continuer</m-button>
    </div>
  </m-step>
  <m-step label="Paiement" icon="mi mi-card-1">
    <p style="margin:0">Paiement à la livraison ou par carte.</p>
    <div stepActions>
      <m-button severity="secondary" variant="outlined" (click)="stepper.previous()">Retour</m-button>
      <m-button (click)="stepper.next()">Valider</m-button>
    </div>
  </m-step>
  <m-step label="Confirmation">
    <p style="margin:0">Merci ! Votre commande est en préparation.</p>
  </m-step>`;

const meta: Meta<StepperArgs> = {
  title: 'Navigation/Stepper',
  component: StepperComponent,
  subcomponents: { StepComponent },
  decorators: [moduleMetadata({ imports: [StepperComponent, StepComponent, ButtonComponent, InputComponent] })],
  parameters: {
    docs: {
      description: {
        component:
          'Steps of a task, one shown at a time. `[(value)]` is the index of the current step. Put the buttons of a step in `<div stepActions>`: they sit at the end, on the right, small. They call `next()` / `previous()` on a reference (`#stepper`). `linear`: the headers only reopen visited steps. Keyboard: the arrows move between the headers, Enter or Space opens one.',
      },
    },
  },
  argTypes: { orientation: { control: 'inline-radio', options: ['horizontal', 'vertical'] } },
  args: { value: 0, linear: false, orientation: 'horizontal' },
  render: (args) => ({
    props: args,
    template: `
      <m-stepper #stepper [(value)]="value" [linear]="linear" [orientation]="orientation" ariaLabel="Commande">
        ${STEPS}
      </m-stepper>`,
  }),
};
export default meta;
type Story = StoryObj<StepperArgs>;

export const Playground: Story = {};
export const Linear: Story = { args: { linear: true } };
export const Vertical: Story = { args: { orientation: 'vertical', value: 1 } };
