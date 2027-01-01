import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { fn } from 'storybook/test';
import type { FileUploader } from './file-upload-request';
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
    hint: 'Images or PDF, up to 2 MB, 3 files',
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
export const Single: Story = { args: { multiple: false, accept: '.pdf', hint: 'Your invoice, as a PDF', preview: false } };
export const Disabled: Story = { args: { disabled: true } };

/** With `url` or `uploader`, it sends the files. This one pretends, and fails one time out of three. */
export const Upload: Story = {
  args: { accept: '', hint: 'Nothing leaves your computer here' },
  render: (args) => {
    let sent = 0;
    const uploader: FileUploader = (_file, { signal, progress }) =>
      new Promise((resolve, reject) => {
        const fails = ++sent % 3 === 0;
        let percent = 0;
        const timer = setInterval(() => {
          progress((percent += 5));
          if (percent < 100 && !(fails && percent > 60)) return;
          clearInterval(timer);
          if (fails) reject(new Error('Refused'));
          else resolve(null);
        }, 120);
        signal.addEventListener('abort', () => clearInterval(timer));
      });
    return {
      props: { ...args, uploader },
      template: `
        <m-file-upload multiple style="max-width:480px" [uploader]="uploader" [preview]="preview" [hint]="hint" />`,
    };
  },
};
