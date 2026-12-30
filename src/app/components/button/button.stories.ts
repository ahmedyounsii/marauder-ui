import { FormsModule } from '@angular/forms';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { fn } from 'storybook/test';
import { InputComponent } from '../input/input.component';
import {
  ButtonComponent,
  type ButtonSeverity,
  type ButtonSize,
  type ButtonVariant,
} from './button.component';

const SEVERITIES: ButtonSeverity[] = ['primary', 'secondary', 'success', 'info', 'warn', 'danger'];
const VARIANTS: ButtonVariant[] = ['filled', 'outlined', 'text'];
const SIZES: ButtonSize[] = ['md', 'sm', 'xs'];

type ButtonArgs = {
  label: string;
  severity: ButtonSeverity;
  variant: ButtonVariant;
  size: ButtonSize;
  icon: string;
  iconPos: 'left' | 'right';
  iconOnly: boolean;
  badge: number;
  block: boolean;
  disabled: boolean;
  loading: boolean;
  ariaLabel: string;
  onClick: () => void;
};

const meta: Meta<ButtonArgs> = {
  title: 'Actions/Button',
  component: ButtonComponent,
  decorators: [moduleMetadata({ imports: [ButtonComponent, InputComponent, FormsModule] })],
  parameters: {
    docs: {
      description: {
        component:
          'The label is the content: `<m-button icon="mi mi-tick" (click)="save()">Save</m-button>`. With `href` it is a link. `type="submit"` sends the form around it.',
      },
    },
  },
  argTypes: {
    severity: { control: 'inline-radio', options: SEVERITIES },
    variant: { control: 'inline-radio', options: VARIANTS },
    size: { control: 'inline-radio', options: SIZES },
    iconPos: { control: 'inline-radio', options: ['left', 'right'] },
  },
  args: {
    label: 'Ajouter au panier',
    severity: 'primary',
    variant: 'filled',
    size: 'md',
    icon: 'mi mi-cart-1',
    iconPos: 'left',
    iconOnly: false,
    badge: 0,
    block: false,
    disabled: false,
    loading: false,
    ariaLabel: '',
    onClick: fn(),
  },
  render: (args) => ({
    props: args,
    template: `
      <m-button [severity]="severity" [variant]="variant" [size]="size" [icon]="icon" [iconPos]="iconPos"
        [iconOnly]="iconOnly" [badge]="badge" [block]="block" [disabled]="disabled" [loading]="loading"
        [ariaLabel]="ariaLabel" (click)="onClick()">{{ label }}</m-button>`,
  }),
};
export default meta;
type Story = StoryObj<ButtonArgs>;

export const Playground: Story = {};

export const Severities: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    props: { severities: SEVERITIES, variants: VARIANTS },
    template: `
      @for (variant of variants; track variant) {
        <div style="display:flex;flex-wrap:wrap;gap:12px;margin-bottom:16px">
          @for (severity of severities; track severity) {
            <m-button [severity]="severity" [variant]="variant">{{ severity }}</m-button>
          }
          <m-button [variant]="variant" disabled>disabled</m-button>
        </div>
      }`,
  }),
};

export const Sizes: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    props: { sizes: SIZES },
    template: `
      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:12px">
        @for (size of sizes; track size) { <m-button icon="mi mi-tick" [size]="size">{{ size }}</m-button> }
      </div>`,
  }),
};

/** Without a visible label, give an `ariaLabel`. */
export const IconOnly: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    template: `
      <div style="display:flex;align-items:center;gap:12px">
        <m-button icon="mi mi-add" iconOnly ariaLabel="Ajouter" />
        <m-button icon="mi mi-edit-1" iconOnly size="sm" severity="secondary" variant="outlined" ariaLabel="Modifier" />
        <m-button icon="mi mi-trash-1" iconOnly size="xs" severity="danger" variant="text" ariaLabel="Supprimer" />
      </div>`,
  }),
};

export const IconOnTheRight: Story = { args: { label: 'Continuer', icon: 'mi mi-arrow-right', iconPos: 'right' } };

export const WithBadge: Story = {
  args: { label: 'Filtres', icon: 'mi mi-filter', badge: 3, severity: 'secondary', variant: 'outlined' },
};

/** Not clickable while `loading`. */
export const Loading: Story = { args: { label: 'Enregistrement...', icon: 'mi mi-tick', loading: true } };

export const Disabled: Story = { args: { disabled: true } };

export const Block: Story = { args: { label: 'Commander', icon: '', block: true } };

export const Link: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    template: `<m-button href="https://github.com/ahmedyounsii/marauder-ui" target="_blank" variant="outlined" icon="mi mi-arrow-right" iconPos="right">Voir sur GitHub</m-button>`,
  }),
};

/** `type="submit"`: a click or Enter in the field sends the form. */
export const SubmitForm: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    props: { email: '', sent: '' },
    template: `
      <form style="display:flex;flex-wrap:wrap;gap:8px" (ngSubmit)="sent = email">
        <m-input type="email" name="email" ariaLabel="E-mail" placeholder="vous@exemple.com" [(ngModel)]="email" />
        <m-button type="submit" [disabled]="!email">S'inscrire</m-button>
      </form>
      @if (sent) { <p role="status" style="margin-top:12px">Envoyé : {{ sent }}</p> }`,
  }),
};
