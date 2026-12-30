import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChildren,
  effect,
  ElementRef,
  forwardRef,
  inject,
  Injector,
  input,
  model,
  signal,
  untracked,
} from '@angular/core';
import { focusByArrow } from '../../shared/a11y/keyboard';
import { UiTranslatePipe } from '../../shared/i18n/translate.pipe';

let nextId = 0;

// One step: its header is drawn by m-stepper, its content is shown while it is the current one.
// [stepActions]: the buttons of the step, always at the end, lined up on the end side (the right,
// the left in right-to-left pages), small (as size="sm", xs stays xs).
@Component({
  selector: 'm-step',
  template: '<ng-content /><ng-content select="[stepActions]" />',
  styleUrl: '../../shared/base.scss',
  styles: `
    :host {
      display: block;
      padding: var(--m-stepper-content-padding);
      color: var(--m-stepper-content-color);
      font-size: var(--m-stepper-content-font-size);
    }

    :host([hidden]) {
      display: none;
    }

    :host(:focus-visible) {
      outline: 2px solid var(--m-stepper-focus-color);
      outline-offset: -2px;
    }

    :host ::ng-deep > [stepActions] {
      display: flex;
      flex-wrap: wrap;
      justify-content: flex-end;
      gap: var(--m-stepper-actions-gap);
      margin-top: var(--m-stepper-actions-margin);
    }

    /* Same variables as size="sm" of m-button */
    :host ::ng-deep > [stepActions] > m-button:not(.xs) {
      --m-btn-size: 34px;
      --m-btn-padding: 0.25rem 0.625rem;
      --m-btn-font-size: 0.8125rem;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'region',
    tabindex: '-1',
    '[id]': 'id',
    '[attr.aria-labelledby]': "id + '-header'",
    '[hidden]': '!current()',
  },
})
export class StepComponent {
  // Translation key or plain text
  readonly label = input('');
  // Second line under the label, e.g. "Address and delivery"
  readonly description = input('');
  // Shown in the circle instead of the number
  readonly icon = input('');
  readonly disabled = input(false, { transform: booleanAttribute });
  // Ticked even when it is not before the current step; false keeps a step before it unticked
  readonly completed = input<boolean | undefined>(undefined);

  readonly id = `m-step-${nextId++}`;
  protected readonly stepper = inject<StepperComponent>(forwardRef(() => StepperComponent));
  protected readonly current = computed(() => this.stepper.currentStep() === this);
}

// Steps of a task, one shown at a time: checkout, sign-up, settings to fill in order.
// [(value)] is the index of the current step. [linear]: the headers only reopen the steps already
// visited, next() moves forward (after the app checked the step); else any header opens its step. Buttons inside the steps call next() / previous()
// on a reference: <m-stepper #stepper> ... <m-button (click)="stepper.next()">.
// Keyboard: Tab reaches the current header, the arrows / Home / End move between the headers,
// Enter or Space opens one.
@Component({
  selector: 'm-stepper',
  imports: [UiTranslatePipe],
  template: `
    <ol
      class="headers"
      [attr.aria-label]="ariaLabel() || ('stepper.label' | mTranslate)"
      (keydown)="onKeydown($event)"
    >
      @for (step of steps(); track step; let i = $index; let last = $last) {
        <li class="item" [class.done]="isCompleted(i)" [class.current]="i === value()">
          <button
            type="button"
            class="header"
            [id]="step.id + '-header'"
            [disabled]="!canOpen(i)"
            [tabIndex]="i === value() ? 0 : -1"
            [attr.aria-current]="i === value() ? 'step' : null"
            [attr.aria-controls]="step.id"
            (click)="select(i)"
          >
            <span class="marker" aria-hidden="true">
              @if (isCompleted(i) && i !== value()) {
                <i class="mi mi-tick"></i>
              } @else if (step.icon()) {
                <i [class]="step.icon()"></i>
              } @else {
                {{ i + 1 }}
              }
            </span>
            <span class="texts">
              <span class="visually-hidden">{{ 'stepper.step' | mTranslate: { step: i + 1, total: steps().length } }}, </span>
              <span class="label">{{ step.label() | mTranslate }}</span>
              @if (step.description()) {
                <span class="description">{{ step.description() | mTranslate }}</span>
              }
              @if (isCompleted(i)) {
                <span class="visually-hidden">, {{ 'stepper.completed' | mTranslate }}</span>
              }
            </span>
          </button>
          @if (!last) {
            <span class="line" aria-hidden="true"></span>
          }
        </li>
      }
    </ol>
    <div class="contents"><ng-content /></div>
  `,
  styleUrls: ['../../shared/base.scss', './stepper.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.vertical]': "orientation() === 'vertical'" },
})
export class StepperComponent {
  readonly value = model(0);
  readonly linear = input(false, { transform: booleanAttribute });
  readonly orientation = input<'horizontal' | 'vertical'>('horizontal');
  // "Steps" in the current language by default
  readonly ariaLabel = input('');

  readonly steps = contentChildren(StepComponent);
  readonly currentStep = computed(() => this.steps()[this.value()]);
  // Furthest step visited, for [linear]
  private readonly reached = signal(0);
  private host = inject<ElementRef<HTMLElement>>(ElementRef);
  private injector = inject(Injector);

  constructor() {
    effect(() => {
      const value = this.value();
      untracked(() => this.reached.update((reached) => Math.max(reached, value)));
    });
  }

  protected isCompleted(index: number): boolean {
    const completed = this.steps()[index]?.completed();
    return completed ?? index < this.value();
  }

  protected canOpen(index: number): boolean {
    const step = this.steps()[index];
    if (!step || step.disabled()) return false;
    return !this.linear() || index <= this.reached();
  }

  select(index: number) {
    if (index === this.value() || !this.canOpen(index)) return;
    this.value.set(index);
  }

  // From a button inside a step: the next step that is not disabled
  next() {
    this.go(1);
  }

  previous() {
    this.go(-1);
  }

  private go(direction: 1 | -1) {
    const steps = this.steps();
    for (let i = this.value() + direction; i >= 0 && i < steps.length; i += direction) {
      if (steps[i].disabled()) continue;
      this.value.set(i);
      // The new step's content receives the focus, so screen readers read it from its start
      afterNextRender(
        () =>
          this.host.nativeElement.ownerDocument
            .getElementById(steps[i].id)
            ?.focus({ preventScroll: true }),
        { injector: this.injector },
      );
      return;
    }
  }

  protected onKeydown(event: KeyboardEvent) {
    const headers = [...this.host.nativeElement.querySelectorAll<HTMLElement>('.header:not(:disabled)')];
    focusByArrow(event, headers, this.orientation() === 'vertical' ? 'vertical' : 'horizontal');
  }
}
