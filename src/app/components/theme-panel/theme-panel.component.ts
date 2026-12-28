import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { ThemeMode, ThemeService } from '../../services/theme.service';
import { PRIMARY_COLORS, PrimaryColor, SURFACE_COLORS, SurfaceColor } from '../../themes/palettes';
import {
  SelectButtonComponent,
  SelectButtonOption,
} from '../selectbutton/selectbutton.component';

// Appearance settings: light / dark / system mode, the primary and the surface colors.
// The choices go to ThemeService, which applies them to the page and remembers them.
// Placed anywhere, e.g. in a settings page. m-header-theme opens the same panel from a button
@Component({
  selector: 'm-theme-panel',
  imports: [SelectButtonComponent, TranslatePipe],
  template: `
    <div class="section">
      <span class="title">{{ 'theme.mode' | translate }}</span>
      <m-selectbutton
        layout="vertical"
        [fluid]="true"
        [options]="modes"
        [value]="theme.mode()"
        [ariaLabel]="'theme.mode' | translate"
        (valueChange)="theme.setMode($event)"
      />
    </div>

    <div class="section" role="group" [attr.aria-label]="'theme.color' | translate">
      <span class="title">{{ 'theme.color' | translate }}</span>
      <div class="swatches">
        @for (color of primaryColors; track color) {
          <button
            type="button"
            class="swatch"
            [style.--m-_swatch]="colorOf(color)"
            [attr.aria-label]="'theme.colors.' + color | translate"
            [title]="'theme.colors.' + color | translate"
            [attr.aria-pressed]="theme.primary() === color"
            (click)="theme.setPrimary(color)"
          >
            @if (theme.primary() === color) {
              <i class="mi mi-tick" aria-hidden="true"></i>
            }
          </button>
        }
      </div>
    </div>

    <div class="section" role="group" [attr.aria-label]="'theme.surface' | translate">
      <span class="title">{{ 'theme.surface' | translate }}</span>
      <div class="swatches">
        @for (color of surfaceColors; track color) {
          <button
            type="button"
            class="swatch"
            [style.--m-_swatch]="colorOf(color)"
            [attr.aria-label]="'theme.surfaces.' + color | translate"
            [title]="'theme.surfaces.' + color | translate"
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
  styleUrl: './theme-panel.component.scss',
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

  protected colorOf(color: PrimaryColor | SurfaceColor) {
    return `var(--m-${color}-500)`;
  }
}
