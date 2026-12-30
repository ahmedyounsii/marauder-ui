// Values of the form, by field name
export type DynamicFormValue = Record<string, unknown>;

// What a rule compares. With several tests, all must pass; with none, the value must be truthy
export type FormTests = {
  equals?: unknown;
  notEquals?: unknown;
  in?: readonly unknown[];
  notIn?: readonly unknown[];
  // Numbers, dates, or texts that sort like dates ('2026-12-31', '08:30')
  gt?: number | string | Date;
  gte?: number | string | Date;
  lt?: number | string | Date;
  lte?: number | string | Date;
  // The array (multiple select) has this item, or the text this part
  contains?: unknown;
  // Regular expression
  matches?: string | RegExp;
  // true: nothing filled in (null, '' or []); false: something is
  empty?: boolean;
};

// One of the fields of the form, by name
export type FormFieldRule = FormTests & { field: string };
// The [data] of the form, by path: 'user.role'
export type FormDataRule = FormTests & { data: string };

export type FormPredicate = (value: DynamicFormValue, data: DynamicFormValue) => boolean;

// Everything but a function can come from JSON:
// { field: 'country', equals: 'tn' }
// { all: [{ field: 'age', gte: 18 }, { not: { data: 'user.role', in: ['guest'] } }] }
export type FormCondition =
  | boolean
  | FormPredicate
  | FormFieldRule
  | FormDataRule
  | { all: readonly FormCondition[] }
  | { any: readonly FormCondition[] }
  | { not: FormCondition };

export function isEmptyFormValue(value: unknown): boolean {
  return value == null || value === '' || (Array.isArray(value) && !value.length);
}

function readPath(data: DynamicFormValue, path: string): unknown {
  return path
    .split('.')
    .reduce<unknown>((at, key) => (at == null ? undefined : (at as DynamicFormValue)[key]), data);
}

// An empty value is neither greater nor lower than anything
function compare(value: unknown, limit: unknown, test: (a: number, b: number) => boolean): boolean {
  return !isEmptyFormValue(value) && test(value as number, limit as number);
}

function passes(value: unknown, tests: FormTests): boolean {
  const checks: boolean[] = [];
  if ('equals' in tests) checks.push(value === tests.equals);
  if ('notEquals' in tests) checks.push(value !== tests.notEquals);
  if (tests.in) checks.push(tests.in.includes(value));
  if (tests.notIn) checks.push(!tests.notIn.includes(value));
  if (tests.gt !== undefined) checks.push(compare(value, tests.gt, (a, b) => a > b));
  if (tests.gte !== undefined) checks.push(compare(value, tests.gte, (a, b) => a >= b));
  if (tests.lt !== undefined) checks.push(compare(value, tests.lt, (a, b) => a < b));
  if (tests.lte !== undefined) checks.push(compare(value, tests.lte, (a, b) => a <= b));
  if ('contains' in tests) {
    checks.push(
      Array.isArray(value)
        ? value.includes(tests.contains)
        : typeof value === 'string' && value.includes(String(tests.contains)),
    );
  }
  // search() starts from the beginning, even with a global expression
  if (tests.matches !== undefined) checks.push(String(value ?? '').search(tests.matches) !== -1);
  if (tests.empty !== undefined) checks.push(isEmptyFormValue(value) === tests.empty);
  return checks.length ? checks.every(Boolean) : !!value;
}

// Is the condition true for these values of the form and this data?
export function checkFormCondition(
  condition: FormCondition,
  value: DynamicFormValue,
  data: DynamicFormValue,
): boolean {
  if (typeof condition === 'boolean') return condition;
  if (typeof condition === 'function') return !!condition(value, data);
  if ('all' in condition) return condition.all.every((c) => checkFormCondition(c, value, data));
  if ('any' in condition) return condition.any.some((c) => checkFormCondition(c, value, data));
  if ('not' in condition) return !checkFormCondition(condition.not, value, data);
  if ('field' in condition) return passes(value[condition.field], condition);
  return passes(readPath(data, condition.data), condition);
}
