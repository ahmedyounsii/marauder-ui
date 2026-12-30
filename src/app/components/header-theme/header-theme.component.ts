import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { UiTranslatePipe } from '../../shared/i18n/translate.pipe';
import {
  BottomDrawerComponent,
  injectIsMobile,
} from '../bottom-drawer/bottom-drawer.component';
import { ButtonComponent } from '../button/button.component';
import { PopoverComponent } from '../popover/popover.component';
import { ThemePanelComponent } from '../theme-panel/theme-panel.component';

// Appearance menu of the header: a button that opens m-theme-panel, in a popover or, on mobile,
// in a bottom sheet
@Component({
  selector: 'm-header-theme',
  imports: [
    UiTranslatePipe,
    BottomDrawerComponent,
    ButtonComponent,
    PopoverComponent,
    ThemePanelComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <m-button severity="secondary" variant="text" size="xs" iconOnly icon="mi mi-color-palette" (click)="toggle($event)" [ariaLabel]="'theme.menu' | mTranslate" />
    @if (isMobile()) {
      @if (sheetOpen()) {
        <m-bottom-drawer [ariaLabel]="'theme.menu' | mTranslate" (doClose)="sheetOpen.set(false)">
          <m-theme-panel class="in-sheet" />
        </m-bottom-drawer>
      }
    } @else {
      <m-popover>
        <m-theme-panel />
      </m-popover>
    }
  `,
  styleUrl: '../../shared/base.scss',
  styles: `
    :host {
      display: flex;
      align-items: center;
    }

    m-popover {
      --m-popover-padding: 0;
    }

    /* The popover and the sheet already have a border */
    m-theme-panel {
      --m-theme-panel-border: none;
    }

    /* The sheet already pads its sides */
    .in-sheet {
      --m-theme-panel-width: 100%;
      --m-theme-panel-section-padding: 0.75rem 0;
    }
  `,
})
export class HeaderThemeComponent {
  readonly isMobile = injectIsMobile();
  readonly sheetOpen = signal(false);
  private popover = viewChild(PopoverComponent);
  private sheet = viewChild(BottomDrawerComponent);

  toggle(event: Event) {
    if (!this.isMobile()) {
      this.popover()?.toggle(event);
    } else if (this.sheetOpen()) {
      this.sheet()?.close();
    } else {
      this.sheetOpen.set(true);
    }
  }
}
