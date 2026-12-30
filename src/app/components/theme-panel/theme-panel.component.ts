import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { focusByArrow } from '../../shared/a11y/keyboard';
import { UiTranslatePipe } from '../../shared/i18n/translate.pipe';
import { ThemeMode, ThemeService } from '../../services/theme.service';
import { PRIMARY_COLORS, PrimaryColor, SURFACE_COLORS, SurfaceColor } from '../../themes/palettes';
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
        @for (color of primaryColors; track color) {
          <button
            type="button"
            class="swatch"
            [tabIndex]="theme.primary() === color ? 0 : -1"
            [style.--m-_swatch]="colorOf(color)"
            [attr.aria-label]="'theme.colors.' + color | mTranslate"
            [title]="'theme.colors.' + color | mTranslate"
            [attr.aria-pressed]="theme.primary() === color"
            [class.light]="color === 'yellow'"
            (click)="theme.setPrimary(color)"
          >
            @if (theme.primary() === color) {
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
  protected readonly primaryColors = PRIMARY_COLORS;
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

  protected colorOf(color: PrimaryColor | SurfaceColor) {
    return `var(--m-${color}-500)`;
  }
}
