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
        <m-accordion-item title="How long does delivery take?" open>
          Delivery takes 2 to 4 days, anywhere in Tunisia.
        </m-accordion-item>
        <m-accordion-item title="How do I pay for my order?">
          You pay in cash, on delivery.
        </m-accordion-item>
        <m-accordion-item title="Can I exchange a T-shirt?">
          Yes, within 7 days, if it hasn't been worn.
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
        <m-accordion-item title="Delivery" icon="mi mi-delivery" open>2 to 4 days, anywhere in Tunisia.</m-accordion-item>
        <m-accordion-item title="Payment" icon="mi mi-money-bag" iconColor="warn">In cash, on delivery.</m-accordion-item>
        <m-accordion-item title="My account" icon="mi mi-user-1" iconColor="info">Change your address and your password.</m-accordion-item>
      </m-accordion>`,
  }),
};

/** `accordionExtra` places something at the end of the title. */
export const WithTags: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    template: `
      <m-accordion>
        <m-accordion-item title="ORD-1042" open>
          <m-tag accordionExtra display="dot" variant="warning">Pending</m-tag>
          2 vintage T-shirts, size M.
        </m-accordion-item>
        <m-accordion-item title="ORD-1041">
          <m-tag accordionExtra display="dot" variant="success">Delivered</m-tag>
          1 hoodie, size L.
        </m-accordion-item>
      </m-accordion>`,
  }),
};

export const Disabled: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    template: `
      <m-accordion>
        <m-accordion-item title="Information">This section is available.</m-accordion-item>
        <m-accordion-item title="Statistics (soon)" disabled>Coming later.</m-accordion-item>
      </m-accordion>`,
  }),
};
