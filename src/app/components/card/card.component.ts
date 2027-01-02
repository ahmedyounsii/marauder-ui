import { ChangeDetectionStrategy, Component, input, numberAttribute } from '@angular/core';

// Box for one item: a product, an article, a person. Slots, all optional:
// [cardMedia] (picture on top, edge to edge), [cardHeader] (next to the title, e.g. a tag or
// a menu button), default body, [cardFooter] (buttons, lined up on the end side).
// For a box with a collapsible header: m-panel.
@Component({
  selector: 'm-card',
  template: `
    <ng-content select="[cardMedia]" />
    @if (title() || subtitle()) {
      <div class="header">
        <div class="titles">
          @if (title()) {
            <div class="title" role="heading" [attr.aria-level]="headingLevel()">{{ title() }}</div>
          }
          @if (subtitle()) {
            <div class="subtitle">{{ subtitle() }}</div>
          }
        </div>
        <ng-content select="[cardHeader]" />
      </div>
    }
    <div class="body"><ng-content /></div>
    <ng-content select="[cardFooter]" />
  `,
  styleUrl: '../../shared/base.scss',
  styles: `
    /* Defaults of the variables. :where() keeps them weak: any rule on m-card overrides them */
    :where(:host) {
      --m-card-border: var(--m-global-border);
      --m-card-background: var(--m-surface-0);
      --m-card-shadow: none;
      --m-card-padding: 16px;
      --m-card-gap: 8px;
      --m-card-title-font-size: 14px;
      --m-card-title-font-weight: 600;
      --m-card-title-color: var(--m-surface-800);
      --m-card-subtitle-font-size: 13px;
      --m-card-subtitle-color: var(--m-surface-600);
      --m-card-content-font-size: 14px;
      --m-card-content-color: var(--m-surface-600);
      --m-card-media-height: auto;
      --m-card-footer-gap: 8px;
      --m-card-header-min-height: 40px;
    }

    :host {
      display: flex;
      flex-direction: column;
      overflow: hidden;
      border: var(--m-card-border);
      /* --m-card-radius comes from themes/global.scss */
      border-radius: var(--m-card-radius);
      background: var(--m-card-background);
      box-shadow: var(--m-card-shadow);
    }

    :host ::ng-deep > [cardMedia] {
      display: block;
      width: 100%;
      height: var(--m-card-media-height);
      object-fit: cover;
    }

    .header {
      display: flex;
      align-items: flex-start;
      gap: var(--m-card-gap);
      padding: var(--m-spacing-sm-plus) var(--m-spacing-md);
      border-bottom: var(--m-card-border);
      min-height: var(--m-card-header-min-height);
    }

    .titles {
      display: flex;
      flex: 1;
      flex-direction: column;
      gap: 2px;
      min-width: 0;
    }

    .title {
      color: var(--m-card-title-color);
      font-size: var(--m-card-title-font-size);
      font-weight: var(--m-card-title-font-weight);
      line-height: 1.3;
    }

    .subtitle {
      color: var(--m-card-subtitle-color);
      font-size: var(--m-card-subtitle-font-size);
    }

    .body {
      flex: 1;
      padding: var(--m-card-padding);
      color: var(--m-card-content-color);
      font-size: var(--m-card-content-font-size);
    }

    .body:empty {
      display: none;
    }

    :host ::ng-deep > [cardFooter] {
      display: flex;
      flex-wrap: wrap;
      justify-content: flex-end;
      gap: var(--m-card-footer-gap);
      padding: 0 var(--m-card-padding) var(--m-card-padding);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CardComponent {
  readonly title = input('');
  readonly subtitle = input('');
  // Level of the title for screen readers: 3 is an <h3>
  readonly headingLevel = input(3, { transform: numberAttribute });
}
