import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { focusByArrow } from '../../shared/a11y/keyboard';
import { UiTranslatePipe } from '../../shared/i18n/translate.pipe';
import { ThemeMode, ThemeService } from '../../services/theme.service';
import { contrastColor, customColor, primaryKey } from '../../themes/brand-color';
import { PRIMARY_COLORS, SURFACE_COLORS, SurfaceColor } from '../../themes/palettes';
import {
  SelectButtonComponent,
  SelectButtonOption,
} from '../selectbutton/selectbutton.component';

// Appearance settings: light / dark / system mode, the primary and the surface colors.
// The choices go to ThemeService, which applies them to the page and remembers them.
// Placed anywhere, e.g. in a settings page. m-header-theme opens the same panel from a button.
// Each row of colors is one Tab stop: the arrows, Home and End move between its colors.
@Component({
  selector: 'm-theme-panel',
  imports: [SelectButtonComponent, UiTranslatePipe],
  template: `
    <div class="section">
      <span class="title">{{ 'theme.mode' | mTranslate }}</span>
      <m-selectbutton
        layout="vertical"
        [fluid]="true"
        [options]="modes"
        [value]="theme.mode()"
        [ariaLabel]="'theme.mode' | mTranslate"
        (valueChange)="$event && theme.setMode($event)"
      />
    </div>

    <div class="section" role="group" [attr.aria-label]="'theme.color' | mTranslate">
      <span class="title">{{ 'theme.color' | mTranslate }}</span>
      <div class="swatches" (keydown)="onSwatchKeydown($event)">
        @for (color of primaryColors(); track color.key) {
          <button
            type="button"
            class="swatch"
            [tabIndex]="selected() === color.key ? 0 : -1"
            [style.--m-_swatch]="color.background"
            [attr.aria-label]="color.label | mTranslate"
            [title]="color.label | mTranslate"
            [attr.aria-pressed]="selected() === color.key"
            [class.light]="color.light"
            (click)="theme.setPrimary(color.value)"
          >
            @if (selected() === color.key) {
              <i class="mi mi-tick" aria-hidden="true"></i>
            }
          </button>
        }
      </div>
    </div>

    <div class="section" role="group" [attr.aria-label]="'theme.surface' | mTranslate">
      <span class="title">{{ 'theme.surface' | mTranslate }}</span>
      <div class="swatches" (keydown)="onSwatchKeydown($event)">
        @for (color of surfaceColors; track color) {
          <button
            type="button"
            class="swatch"
            [tabIndex]="theme.surface() === color ? 0 : -1"
            [style.--m-_swatch]="colorOf(color)"
            [attr.aria-label]="'theme.surfaces.' + color | mTranslate"
            [title]="'theme.surfaces.' + color | mTranslate"
            [attr.aria-pressed]="theme.surface() === color"
            (click)="theme.setSurface(color)"
          >
            @if (theme.surface() === color) {
              <i class="mi mi-tick" aria-hidden="true"></i>
            }
          </button>
        }
      </div>
    </div>
  `,
  styleUrls: ['../../shared/base.scss', './theme-panel.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ThemePanelComponent {
  protected readonly theme = inject(ThemeService);
  protected readonly selected = computed(() => primaryKey(this.theme.primary()));
  // The color of provideUi() and the current one come first when they are not built-in palettes
  protected readonly primaryColors = computed(() => {
    const colors = [this.theme.defaultPrimary, this.theme.primary(), ...PRIMARY_COLORS];
    const byKey = new Map(colors.map((value) => [primaryKey(value), value]));
    const swatches = [...byKey].map(([key, value]) => {
      const custom = customColor(value);
      return {
        key,
        value,
        // A custom color has no name: its code is read instead
        label: custom ?? `theme.colors.${key}`,
        background: custom ?? `var(--m-${key}-500)`,
        light: custom ? contrastColor(custom) === '#000000' : key === 'yellow',
        order: custom ? -1 : PRIMARY_COLORS.findIndex((name) => name === key),
      };
    });
    return swatches.sort((a, b) => a.order - b.order);
  });
  protected readonly surfaceColors = SURFACE_COLORS;
  protected readonly modes: SelectButtonOption<ThemeMode>[] = [
    { value: 'light', label: 'theme.modes.light', icon: 'mi mi-sun-1' },
    { value: 'dark', label: 'theme.modes.dark', icon: 'mi mi-moon' },
    { value: 'system', label: 'theme.modes.system', icon: 'mi mi-monitor-1' },
  ];

  protected onSwatchKeydown(event: KeyboardEvent) {
    const row = event.currentTarget as HTMLElement;
    focusByArrow(event, [...row.querySelectorAll<HTMLElement>('button.swatch')]);
  }

  protected colorOf(color: SurfaceColor) {
    return `var(--m-${color}-500)`;
  }
}
