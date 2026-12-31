import { FormsModule } from '@angular/forms';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { ButtonComponent } from '../../../components/button/button.component';
import { InputComponent } from '../../../components/input/input.component';
import { SelectComponent } from '../../../components/select/select.component';
import { DialogComponent } from './dialog.component';

type DialogArgs = {
  open: boolean;
  header: string;
  width: string;
  closable: boolean;
  dismissableMask: boolean;
};

const meta: Meta<DialogArgs> = {
  title: 'Overlays/Dialog',
  component: DialogComponent,
  decorators: [moduleMetadata({ imports: [ButtonComponent, DialogComponent, InputComponent, SelectComponent, FormsModule] })],
  // In its own frame on the docs page: an open dialog covers the whole document
  parameters: { docs: { story: { inline: false, height: '420px' } } },
  args: {
    open: false,
    header: 'Share the design',
    width: '480px',
    closable: true,
    dismissableMask: true,
  },
  render: (args) => ({
    props: args,
    template: `
      <m-button (click)="open = true">Open the dialog</m-button>
      <m-dialog [(open)]="open" [header]="header" [width]="width" [closable]="closable" [dismissableMask]="dismissableMask">
        <p>Every visitor of the shop will see your design.</p>
        <div dialogFooter class="dialog-actions">
          <m-button severity="secondary" variant="text" size="xs" (click)="open = false">Cancel</m-button>
          <m-button size="xs" (click)="open = false">Share</m-button>
        </div>
      </m-dialog>`,
  }),
};
export default meta;
type Story = StoryObj<DialogArgs>;

export const Playground: Story = {};
export const Open: Story = { args: { open: true } };

/** The select opens in the top layer, above the dialog. */
export const WithForm: Story = {
  args: { open: true, header: 'Edit the design' },
  render: (args) => ({
    props: { ...args, name: 'Vintage car', category: null, categories: ['Anime', 'Music', 'Cars', 'Movies'] },
    template: `
      <m-button (click)="open = true">Edit</m-button>
      <m-dialog [(open)]="open" [header]="header" [width]="width" [closable]="closable" [dismissableMask]="dismissableMask">
        <div style="display:grid;gap:6px">
          <label for="design-name">Name</label>
          <m-input inputId="design-name" fluid [(ngModel)]="name" />
          <label for="design-category" style="margin-top:8px">Category</label>
          <m-select inputId="design-category" [fluid]="true" [options]="categories" placeholder="Choose a category" [(ngModel)]="category" />
        </div>
        <div dialogFooter class="dialog-actions">
          <m-button severity="secondary" variant="text" size="xs" (click)="open = false">Cancel</m-button>
          <m-button size="xs" (click)="open = false">Save</m-button>
        </div>
      </m-dialog>`,
  }),
};

export const LongContent: Story = {
  args: { open: true, header: 'Terms of sale' },
  render: (args) => ({
    props: { ...args, lines: Array.from({ length: 40 }, (_, i) => i + 1) },
    template: `
      <m-button (click)="open = true">Open</m-button>
      <m-dialog [(open)]="open" [header]="header" [width]="width">
        @for (line of lines; track line) { <p>Section {{ line }}: sample content that scrolls.</p> }
        <div dialogFooter class="dialog-actions">
          <m-button size="xs" (click)="open = false">Got it</m-button>
        </div>
      </m-dialog>`,
  }),
};
