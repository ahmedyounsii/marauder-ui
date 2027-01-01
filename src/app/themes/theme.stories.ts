import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { ButtonComponent } from '../components/button/button.component';
import { ColorPickerComponent } from '../components/color-picker/color-picker.component';
import { ThemeService } from '../services/theme.service';
import { customColor } from './brand-color';
import { SURFACE_COLORS } from './palettes';

const SHADES = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
const ROWS = ['primary', 'green', 'red', 'amber', 'orange', 'yellow', 'blue', 'indigo'];

@Component({
  selector: 'story-colors',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @for (row of rows(); track row) {
      <h2>{{ row }}</h2>
      <div class="row" [style.grid-template-columns]="'repeat(' + shades().length + ', minmax(0, 1fr))'">
        @for (shade of shades(); track shade) {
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
  readonly rows = input<readonly string[]>(ROWS);
  readonly shades = input(SHADES);
}

@Component({
  selector: 'story-brand-color',
  imports: [ButtonComponent, ColorPickerComponent, ColorsStory],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="line">
      <m-color-picker
        ariaLabel="Brand color"
        placeholder="Pick a color"
        [presets]="presets"
        [value]="color()"
        (valueChange)="$event && theme.setPrimary($event)"
      />
      @if (color()) {
        <m-button>Filled</m-button>
        <m-button variant="outlined">Outlined</m-button>
        <m-button severity="secondary" (click)="theme.setPrimary(theme.defaultPrimary)">
          Default color
        </m-button>
      }
    </div>
    <story-colors [rows]="['primary']" />
  `,
  styles: `
    .line {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      align-items: center;
    }
  `,
})
class BrandColorStory {
  protected readonly theme = inject(ThemeService);
  protected readonly color = computed(() => customColor(this.theme.primary()));
  protected readonly presets = ['#7c3aed', '#0369a1', '#be185d', '#fde047'];
}

const meta: Meta = { title: 'Theme', parameters: { controls: { disable: true } }, tags: ['!autodocs'] };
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

/** Every surface palette (`--m-<name>-*`). Shade 0 is the lightest in light mode and the darkest in dark mode. */
export const Surface: StoryObj = {
  render: () => ({
    props: { rows: SURFACE_COLORS, shades: [0, ...SHADES] },
    template: `<story-colors [rows]="rows" [shades]="shades" />`,
    moduleMetadata: { imports: [ColorsStory] },
  }),
};

/** Pick the color of your brand: `provideUi({ theme: { primary: '#7c3aed' } })`, or `ThemeService.setPrimary('#7c3aed')` at runtime. It is the shade 500, the others are made from it, and the texts on it are black or white, whichever can be read. */
export const BrandColor: StoryObj = {
  render: () => ({
    template: '<story-brand-color />',
    moduleMetadata: { imports: [BrandColorStory] },
  }),
};
