import type { Meta, StoryObj } from '@storybook/angular-vite';
import { TokensDocsComponent } from './tokens-docs.component';

const meta: Meta = {
  title: 'Theme/Component tokens',
  parameters: { controls: { disable: true } },
  tags: ['!autodocs'],
};
export default meta;

/** Every CSS variable of the components, from `tokens.json` (written by `npm run tokens`). */
export const AllTokens: StoryObj = {
  render: () => ({
    template: '<story-tokens />',
    moduleMetadata: { imports: [TokensDocsComponent] },
  }),
};
