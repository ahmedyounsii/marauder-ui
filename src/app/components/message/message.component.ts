import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type MessageSeverity = 'primary' | 'secondary' | 'success' | 'info' | 'warn' | 'error';

const ICONS: Record<MessageSeverity, string> = {
  primary: 'mi mi-info-circle',
  secondary: 'mi mi-info-circle',
  success: 'mi mi-tick-circle',
  info: 'mi mi-info-circle',
  warn: 'mi mi-warning-triangle',
  error: 'mi mi-close-circle',
};

// Inline feedback box: [text] or projected content, colored by its severity.
// Errors are announced right away (alert), the others politely (status)
@Component({
    selector: 'm-message',
    template: `
    <i [class]="icon()" aria-hidden="true"></i>
    <span class="text">{{ text() }}<ng-content /></span>
  `,
    styleUrls: ['../../shared/base.scss', './message.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
      '[attr.data-severity]': 'severity()',
      '[attr.role]': "severity() === 'error' ? 'alert' : 'status'",
    }
})
export class MessageComponent {
  readonly severity = input<MessageSeverity>('info');
  readonly text = input('');

  protected readonly icon = computed(() => ICONS[this.severity()] ?? ICONS.info);
}
