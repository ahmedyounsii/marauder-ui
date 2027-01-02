// Keeps the public API in the Controls and the docs tables: the inputs, the outputs, and the methods
// below. Storybook would also list the signals and the handlers made for the templates.

// Methods to call from an app, by component. Add the new ones here
const METHODS = {
  BottomDrawerComponent: ['close'],
  CarouselComponent: ['goTo'],
  ColorPickerComponent: ['close', 'focus'],
  DatepickerComponent: ['focus'],
  DialogComponent: ['close'],
  DrawerComponent: ['close'],
  DynamicFormComponent: ['focus', 'reset', 'submit'],
  EditableTableComponent: ['exportCsv', 'exportExcel', 'openColumns', 'resetState'],
  FileUploadComponent: ['cancel', 'retry', 'upload'],
  InputChipsComponent: ['focus'],
  InputComponent: ['focus'],
  InputMaskComponent: ['focus'],
  InputOtpComponent: ['focus'],
  MenuComponent: ['hide', 'show', 'showAt', 'toggle'],
  PhoneInputComponent: ['focus'],
  PopoverComponent: ['hide', 'show', 'toggle'],
  ScreenDisplayComponent: ['edit'],
  StepperComponent: ['next', 'previous'],
  TableComponent: ['exportCsv', 'exportExcel', 'openColumns', 'resetState'],
  TextareaComponent: ['focus'],
};

function publicApi(docgen) {
  if (!docgen?.argTypes) return docgen;
  const methods = METHODS[docgen.name] ?? [];
  const argTypes = Object.entries(docgen.argTypes).filter(
    ([name, { table }]) =>
      !['properties', 'methods'].includes(table?.category) || methods.includes(name),
  );
  return { ...docgen, argTypes: Object.fromEntries(argTypes) };
}

// Storybook gives the docgen of the framework as `next`, and expects one result per input
export const createDocgenProvider = () => (next) => async (inputs) =>
  (await next(inputs)).map((result) =>
    result.status === 'fulfilled' ? { ...result, value: publicApi(result.value) } : result,
  );
