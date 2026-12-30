import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { fn } from 'storybook/test';
import { FileUploadComponent } from './file-upload.component';

type FileUploadArgs = {
  multiple: boolean;
  accept: string;
  maxFileSize: number;
  maxFiles: number;
  preview: boolean;
  hint: string;
  disabled: boolean;
  filesChange: () => void;
  rejected: () => void;
};

const meta: Meta<FileUploadArgs> = {
  title: 'Forms/FileUpload',
  component: FileUploadComponent,
  decorators: [moduleMetadata({ imports: [FileUploadComponent] })],
  parameters: {
    docs: {
      description: {
        component:
          'Files picked with the button or dropped on the zone: `[(files)]` or forms (a `File[]`). `accept`, `maxFileSize` (bytes) and `maxFiles` turn files away with a message and `(rejected)`. Sending them is the app\'s job, on `(filesChange)`.',
      },
    },
  },
  args: {
    multiple: true,
    accept: 'image/*,.pdf',
    maxFileSize: 2_000_000,
    maxFiles: 3,
    preview: true,
    hint: 'Images ou PDF, 2 Mo au maximum, 3 fichiers',
    disabled: false,
    filesChange: fn() as never,
    rejected: fn() as never,
  },
  render: (args) => ({
    props: args,
    template: `
      <m-file-upload style="max-width:480px" [multiple]="multiple" [accept]="accept" [maxFileSize]="maxFileSize"
        [maxFiles]="maxFiles" [preview]="preview" [hint]="hint" [disabled]="disabled"
        (filesChange)="filesChange()" (rejected)="rejected()" />`,
  }),
};
export default meta;
type Story = StoryObj<FileUploadArgs>;

export const Playground: Story = {};
export const Single: Story = { args: { multiple: false, accept: '.pdf', hint: 'Votre facture, en PDF', preview: false } };
export const Disabled: Story = { args: { disabled: true } };
