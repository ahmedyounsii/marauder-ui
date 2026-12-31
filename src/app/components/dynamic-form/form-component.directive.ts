import {
  ComponentRef,
  Directive,
  inject,
  input,
  OnChanges,
  output,
  outputBinding,
  reflectComponentType,
  SimpleChange,
  SimpleChanges,
  Type,
  ViewContainerRef,
} from '@angular/core';
import { FormControl, FormControlDirective, NgControl } from '@angular/forms';

// The one of Angular is not standalone, which createComponent() needs
@Directive({
  selector: '[mFormControl]',
  providers: [{ provide: NgControl, useExisting: StandaloneControlDirective }],
})
class StandaloneControlDirective extends FormControlDirective {
  // Not by a binding: the component could then not get its inputs with setInput()
  connect(control: FormControl) {
    const previous = this.form;
    if (control === previous) return;
    this.form = control;
    this.ngOnChanges({ form: new SimpleChange(previous, control, !previous) });
  }
}

// Draws the component of a 'component' field. Its value goes through its `value` model
// (value = model()), or its ControlValueAccessor when it has none
@Directive({ selector: '[mFormComponent]' })
export class FormComponentDirective implements OnChanges {
  readonly mFormComponent = input.required<Type<unknown>>();
  readonly control = input.required<FormControl>();
  readonly value = input<unknown>();
  // The ones of the field
  readonly inputs = input<Record<string, unknown>>({});
  // Only given to the components that have these inputs
  readonly optionalInputs = input<Record<string, unknown>>({});
  readonly picked = output<unknown>();

  private readonly container = inject(ViewContainerRef);
  private component?: ComponentRef<unknown>;
  private known = new Set<string>();
  private hasModel = false;

  ngOnChanges(changes: SimpleChanges) {
    if (changes['mFormComponent']) this.create();
    const { component } = this;
    if (!component) return;
    for (const [name, value] of Object.entries(this.optionalInputs())) {
      if (this.known.has(name)) component.setInput(name, value);
    }
    for (const [name, value] of Object.entries(this.inputs())) component.setInput(name, value);
    if (this.hasModel) component.setInput('value', this.value());
    else component.injector.get(StandaloneControlDirective).connect(this.control());
  }

  private create() {
    this.container.clear();
    const type = this.mFormComponent();
    const mirror = reflectComponentType(type);
    this.known = new Set(mirror?.inputs.map(({ templateName }) => templateName));
    this.hasModel =
      this.known.has('value') &&
      !!mirror?.outputs.some(({ templateName }) => templateName === 'valueChange');
    this.component = this.container.createComponent(
      type,
      this.hasModel
        ? { bindings: [outputBinding('valueChange', (value) => this.picked.emit(value))] }
        : { directives: [StandaloneControlDirective] },
    );
  }
}
