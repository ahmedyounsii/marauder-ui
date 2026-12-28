import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { TagComponent } from '../tag/tag.component';
import { AccordionComponent, AccordionItemComponent } from './accordion.component';

type AccordionArgs = { multiple: boolean; headingLevel: number };

const meta: Meta<AccordionArgs> = {
  title: 'Display/Accordion',
  component: AccordionComponent,
  subcomponents: { AccordionItemComponent },
  decorators: [
    moduleMetadata({ imports: [AccordionComponent, AccordionItemComponent, TagComponent] }),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'Sections to open and close: `<m-accordion>` holds `<m-accordion-item title="...">` with their content. Opening one closes the others, unless `multiple`. `[(open)]` on an item controls it from outside.',
      },
    },
  },
  args: { multiple: false, headingLevel: 3 },
  render: (args) => ({
    props: args,
    template: `
      <m-accordion [multiple]="multiple" [headingLevel]="headingLevel">
        <m-accordion-item title="Quels sont les délais de livraison ?" open>
          La livraison prend 2 à 4 jours partout en Tunisie.
        </m-accordion-item>
        <m-accordion-item title="Comment payer ma commande ?">
          Vous payez en espèces, à la livraison.
        </m-accordion-item>
        <m-accordion-item title="Puis-je échanger un t-shirt ?">
          Oui, sous 7 jours, s'il n'a pas été porté.
        </m-accordion-item>
      </m-accordion>`,
  }),
};
export default meta;
type Story = StoryObj<AccordionArgs>;

export const Playground: Story = {};

/** Several sections can stay open. */
export const Multiple: Story = { args: { multiple: true } };

export const WithIcons: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    template: `
      <m-accordion>
        <m-accordion-item title="Livraison" icon="mi mi-delivery" open>2 à 4 jours partout en Tunisie.</m-accordion-item>
        <m-accordion-item title="Paiement" icon="mi mi-money-bag" iconColor="warn">En espèces, à la livraison.</m-accordion-item>
        <m-accordion-item title="Mon compte" icon="mi mi-user-1" iconColor="info">Modifiez votre adresse et votre mot de passe.</m-accordion-item>
      </m-accordion>`,
  }),
};

/** `accordionExtra` places something at the end of the title. */
export const WithTags: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    template: `
      <m-accordion>
        <m-accordion-item title="CMD-1042" open>
          <m-tag accordionExtra display="dot" variant="warning">En attente</m-tag>
          2 t-shirts vintage, taille M.
        </m-accordion-item>
        <m-accordion-item title="CMD-1041">
          <m-tag accordionExtra display="dot" variant="success">Livrée</m-tag>
          1 sweat à capuche, taille L.
        </m-accordion-item>
      </m-accordion>`,
  }),
};

export const Disabled: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    template: `
      <m-accordion>
        <m-accordion-item title="Informations">Section disponible.</m-accordion-item>
        <m-accordion-item title="Statistiques (bientôt)" disabled>Section à venir.</m-accordion-item>
      </m-accordion>`,
  }),
};
