import type { Meta, StoryObj } from '@storybook/angular-vite';
import { UtilitiesDocsComponent, type UtilitiesPage } from './utilities-docs.component';

const meta: Meta = {
  title: 'Theme/Utilities',
  parameters: { controls: { disable: true } },
  tags: ['!autodocs'],
};
export default meta;

// Utility classes (themes/spacing.scss, layout.scss, text.scss...)
const utilities = (page: UtilitiesPage): StoryObj => ({
  render: () => ({
    template: `<story-utilities page="${page}" />`,
    moduleMetadata: { imports: [UtilitiesDocsComponent] },
  }),
});

export const Spacing = utilities('spacing');
export const FlexAndGrid = utilities('layout');
export const FontSizes = utilities('fontSizes');
export const FontWeights = utilities('fontWeights');
export const TextColors = utilities('textColors');
export const BackgroundColors = utilities('backgrounds');
export const BorderColors = utilities('borders');
export const BorderRadius = utilities('radius');
