import type { Meta, StoryObj } from '@storybook/angular-vite';

type ButtonArgs = {
  label: string;
  severity: 'primary' | 'secondary' | 'success' | 'danger';
  variant: 'filled' | 'outlined' | 'text';
  size: 'default' | 'sm' | 'xs';
  icon: string;
  badge: number;
  block: boolean;
  disabled: boolean;
};

const classes = ({ severity, variant, size, block }: Partial<ButtonArgs>) =>
  [
    'm-btn',
    severity && severity !== 'primary' ? `m-btn-${severity}` : '',
    variant && variant !== 'filled' ? `m-btn-${variant}` : '',
    size && size !== 'default' ? `m-btn-${size}` : '',
    block ? 'm-btn-block' : '',
  ]
    .filter(Boolean)
    .join(' ');

const meta: Meta<ButtonArgs> = {
  title: 'Actions/Button',
  parameters: {
    docs: {
      description: {
        component:
          'Native `<button>` or `<a>` styled with classes from `themes/buttons.scss`: `m-btn`, a severity (`m-btn-secondary`, `-success`, `-danger`), a variant (`-outlined`, `-text`) and a size (`-sm`, `-xs`, `-icon-sm`, `-icon-xs`).',
      },
    },
  },
  argTypes: {
    severity: { control: 'inline-radio', options: ['primary', 'secondary', 'success', 'danger'] },
    variant: { control: 'inline-radio', options: ['filled', 'outlined', 'text'] },
    size: { control: 'inline-radio', options: ['default', 'sm', 'xs'] },
  },
  args: {
    label: 'Ajouter au panier',
    severity: 'primary',
    variant: 'filled',
    size: 'default',
    icon: 'mi mi-cart-1',
    badge: 0,
    block: false,
    disabled: false,
  },
  render: (args) => ({
    props: args,
    template: `
      <button type="button" class="${classes(args)}" [disabled]="disabled">
        ${args.icon ? `<i class="${args.icon}" aria-hidden="true"></i>` : ''}
        <span>{{ label }}</span>
        ${args.badge ? '<span class="m-btn-badge">{{ badge }}</span>' : ''}
      </button>`,
  }),
};
export default meta;
type Story = StoryObj<ButtonArgs>;

export const Playground: Story = {};

const SEVERITIES = ['primary', 'secondary', 'success', 'danger'] as const;
const VARIANTS = ['filled', 'outlined', 'text'] as const;

export const Severities: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    template: VARIANTS.map(
      (variant) => `
      <div style="display:flex;flex-wrap:wrap;gap:12px;margin-bottom:16px">
        ${SEVERITIES.map(
          (severity) =>
            `<button type="button" class="${classes({ severity, variant })}"><span>${severity}</span></button>`,
        ).join('')}
        <button type="button" class="${classes({ variant })}" disabled><span>disabled</span></button>
      </div>`,
    ).join(''),
  }),
};

export const Sizes: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    template: `
      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:12px">
        <button type="button" class="m-btn"><i class="mi mi-tick" aria-hidden="true"></i><span>Default</span></button>
        <button type="button" class="m-btn m-btn-sm"><i class="mi mi-tick" aria-hidden="true"></i><span>Small</span></button>
        <button type="button" class="m-btn m-btn-xs"><i class="mi mi-tick" aria-hidden="true"></i><span>Extra small</span></button>
      </div>`,
  }),
};

export const IconOnly: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    template: `
      <div style="display:flex;align-items:center;gap:12px">
        <button type="button" class="m-btn m-btn-icon-sm" aria-label="Ajouter"><i class="mi mi-add" aria-hidden="true"></i></button>
        <button type="button" class="m-btn m-btn-secondary m-btn-outlined m-btn-icon-xs" aria-label="Modifier"><i class="mi mi-edit-1" aria-hidden="true"></i></button>
        <button type="button" class="m-btn m-btn-danger m-btn-text m-btn-icon-xs" aria-label="Supprimer"><i class="mi mi-trash-1" aria-hidden="true"></i></button>
        <button type="button" class="m-btn-close" style="margin-left:0" aria-label="Fermer"><i class="mi mi-close" aria-hidden="true"></i></button>
      </div>`,
  }),
};

export const WithBadge: Story = { args: { label: 'Filtres', icon: 'mi mi-filter', badge: 3, severity: 'secondary', variant: 'outlined' } };

export const Loading: Story = { args: { label: 'Enregistrement...', icon: 'mi mi-loading mi-spin', disabled: true } };

export const Block: Story = { args: { label: 'Commander', icon: '', block: true } };
