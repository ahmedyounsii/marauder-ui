import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { InputComponent } from '../components/input/input.component';
import iconsCss from './marauder-icons/marauder-icons.css?raw';

const SHADES = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
const ROWS = ['primary', 'surface', 'green', 'red', 'amber', 'orange', 'blue', 'indigo'];

@Component({
  selector: 'story-colors',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @for (row of rows; track row) {
      <h2>{{ row }}</h2>
      <div class="row">
        @for (shade of shades; track shade) {
          <div class="swatch">
            <span [style.background]="'var(--m-' + row + '-' + shade + ')'"></span>
            <small>{{ shade }}</small>
          </div>
        }
      </div>
    }
  `,
  styles: `
    h2 {
      margin: 16px 0 6px;
      font-size: 14px;
      font-weight: 700;
      text-transform: capitalize;
    }
    .row {
      display: grid;
      grid-template-columns: repeat(11, minmax(0, 1fr));
      gap: 4px;
    }
    .swatch span {
      display: block;
      height: 44px;
      border: var(--m-global-border);
    }
    small {
      font-size: 11px;
    }
  `,
})
class ColorsStory {
  rows = ROWS;
  shades = SHADES;
}

@Component({
  selector: 'story-icons',
  imports: [InputComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <m-input
      icon="mi mi-search-1"
      ariaLabel="Search an icon"
      placeholder="cart, heart, trash..."
      [(value)]="query"
    />
    <p role="status">{{ found().length }} icons. Click one to copy its class.</p>
    <div class="grid">
      @for (icon of found(); track icon) {
        <button type="button" [title]="icon" (click)="copy(icon)">
          <i class="mi {{ icon }}" aria-hidden="true"></i>
          <span>{{ copied() === icon ? 'Copied' : icon }}</span>
        </button>
      }
    </div>
  `,
  styles: `
    p {
      margin: 12px 0;
      font-size: 13px;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
      gap: 8px;
    }
    button {
      display: grid;
      justify-items: center;
      gap: 8px;
      min-width: 0;
      padding: 14px 6px;
      border: var(--m-global-border);
      background: none;
      color: inherit;
    }
    button:hover {
      background: var(--m-surface-100);
    }
    i {
      font-size: 22px;
    }
    button span {
      max-width: 100%;
      overflow: hidden;
      font-size: 11px;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  `,
})
class IconsStory {
  private readonly all = [...iconsCss.matchAll(/^\.(mi-[\w-]+):+before/gm)].map((m) => m[1]);
  readonly query = signal('');
  readonly copied = signal('');
  readonly found = computed(() => {
    const query = this.query().trim().toLowerCase();
    return this.all.filter((icon) => icon.includes(query));
  });

  async copy(icon: string) {
    await navigator.clipboard?.writeText(`mi ${icon}`);
    this.copied.set(icon);
  }
}

const meta: Meta = { title: 'Foundations', parameters: { controls: { disable: true } }, tags: ['!autodocs'] };
export default meta;

/** Files in `public/logo`. The `-dark` ones go on dark backgrounds. */
export const Logo: StoryObj = {
  render: () => ({
    template: `
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:16px">
        <div style="display:grid;gap:32px;justify-items:center;padding:40px 24px;background:#fafafa;border:var(--m-global-border)">
          <img src="logo/marauder-ui.svg" alt="marauder ui" style="max-width:100%" />
          <img src="logo/icon.svg" alt="" />
        </div>
        <div style="display:grid;gap:32px;justify-items:center;padding:40px 24px;background:#09090b;border:var(--m-global-border)">
          <img src="logo/marauder-ui-dark.svg" alt="marauder ui" style="max-width:100%" />
          <img src="logo/icon-dark.svg" alt="" />
        </div>
      </div>`,
  }),
};

export const Colors: StoryObj = { render: () => ({ template: '<story-colors />', moduleMetadata: { imports: [ColorsStory] } }) };

export const Icons: StoryObj = { render: () => ({ template: '<story-icons />', moduleMetadata: { imports: [IconsStory] } }) };

export const Typography: StoryObj = {
  render: () => ({
    template: `
      <h1>Titre 1</h1><h2>Titre 2</h2><h3>Titre 3</h3><h4>Titre 4</h4>
      <p>Texte courant en Montserrat : votre design imprimé sur t-shirt.</p>
      <p style="font-weight:700">Texte en gras</p>
      <small>Petit texte</small>`,
  }),
};
