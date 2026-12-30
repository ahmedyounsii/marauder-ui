import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { NavTabComponent, NavTabsComponent } from './nav-tabs.component';

type Size = string | number | null;
type NavTabsArgs = {
  value: string;
  fluid: boolean;
  contentBlock: boolean;
  contentPadding: Size;
  contentPaddingX: Size;
  contentPaddingY: Size;
};

const meta: Meta<NavTabsArgs> = {
  title: 'Display/NavTabs',
  component: NavTabsComponent,
  subcomponents: { NavTabComponent },
  decorators: [moduleMetadata({ imports: [NavTabsComponent, NavTabComponent] })],
  argTypes: {
    contentPadding: { control: 'text' },
    contentPaddingX: { control: 'text' },
    contentPaddingY: { control: 'text' },
  },
  args: {
    value: 'details',
    fluid: false,
    contentBlock: true,
    contentPadding: null,
    contentPaddingX: null,
    contentPaddingY: null,
  },
  render: (args) => ({
    props: args,
    template: `
      <m-nav-tabs [(value)]="value" [fluid]="fluid" [contentBlock]="contentBlock" ariaLabel="Produit"
        [contentPadding]="contentPadding" [contentPaddingX]="contentPaddingX" [contentPaddingY]="contentPaddingY">
        <m-nav-tab value="details" label="Détails">T-shirt vintage en coton, coupe droite.</m-nav-tab>
        <m-nav-tab value="delivery" label="Livraison">2 à 4 jours partout en Tunisie.</m-nav-tab>
        <m-nav-tab value="reviews" label="Avis">12 avis, 4,5 sur 5.</m-nav-tab>
      </m-nav-tabs>`,
  }),
};
export default meta;
type Story = StoryObj<NavTabsArgs>;

export const Playground: Story = {};

export const WithIcons: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    template: `
      <m-nav-tabs ariaLabel="Compte">
        <m-nav-tab label="Profil" icon="mi mi-user-1">Nom, e-mail et téléphone.</m-nav-tab>
        <m-nav-tab label="Commandes" icon="mi mi-cart-1" badge="3">3 commandes en cours.</m-nav-tab>
        <m-nav-tab label="Adresses" icon="mi mi-delivery">Une adresse à Tunis.</m-nav-tab>
        <m-nav-tab label="Statistiques" disabled>Bientôt.</m-nav-tab>
      </m-nav-tabs>`,
  }),
};

/** `fluid`: the tabs share the whole width. */
export const Fluid: Story = { args: { fluid: true } };

/** `[contentBlock]="false"`: no border around the contents. */
export const WithoutBorder: Story = { args: { contentBlock: false } };

/** `contentPadding`, `contentPaddingX` and `contentPaddingY` replace the default padding. */
export const ContentPadding: Story = { args: { contentPaddingX: 24, contentPaddingY: 32 } };

/** On a small screen the row scrolls, with a fade on the side of the hidden tabs. */
export const ManyTabs: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    props: { months: ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août'] },
    template: `
      <m-nav-tabs value="Mai" ariaLabel="Mois" style="max-width:420px">
        @for (month of months; track month) {
          <m-nav-tab [label]="month">Ventes : {{ month }}.</m-nav-tab>
        }
      </m-nav-tabs>`,
  }),
};

/** Without content, e.g. to change the page: follow `(valueChange)`. */
export const NavigationOnly: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    props: { page: 'home' },
    template: `
      <m-nav-tabs [(value)]="page" ariaLabel="Pages">
        <m-nav-tab value="home" label="Accueil" />
        <m-nav-tab value="shop" label="Boutique" />
        <m-nav-tab value="contact" label="Contact" />
      </m-nav-tabs>
      <p style="margin-top:16px;font-size:14px">Page : {{ page }}</p>`,
  }),
};
