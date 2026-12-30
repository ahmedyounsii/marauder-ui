import type { Meta, StoryObj } from '@storybook/angular-vite';
import { IntroductionComponent } from './introduction.component';

const meta: Meta = {
  title: 'Introduction',
  component: IntroductionComponent,
  parameters: { layout: 'fullscreen', controls: { disable: true } },
  // The page is written in English, so are the texts of its components
  globals: { language: 'en' },
  tags: ['!autodocs'],
};
export default meta;

export const Introduction: StoryObj = {};
