// What check-ssr.mjs renders: templates by component class, with the props they read. The components
// that are not here are rendered as they are, without inputs. Add the ones that need data, a parent
// or an open state to show something
const TREE = [
  { key: 'a', label: 'Clothes', name: 'Ann', children: [{ key: 'b', label: 'Hats', name: 'Bob' }] },
  { key: 'c', label: 'Shoes', name: 'Cat' },
];
const LINKS = [
  { label: 'Home', icon: 'mi mi-home-1', href: '/' },
  { label: 'Shop', items: [{ label: 'Orders' }, { label: 'Products', disabled: true }] },
];
const OPTIONS = [
  { value: 'one', label: 'One' },
  { value: 'two', label: 'Two' },
];
const COLUMNS = [
  { field: 'name', title: 'Name', sortable: true, filterable: true, editor: true },
  { field: 'price', title: 'Price', type: 'currency', currency: 'EUR', editor: true },
  { field: 'day', title: 'Day', type: 'date', filterable: true },
  { field: 'paid', title: 'Paid', type: 'boolean' },
  { field: 'state', title: 'State', type: 'tag', tags: { new: { label: 'New' } } },
];
const ROWS = Array.from({ length: 30 }, (_, id) => ({
  id,
  name: `Product ${id}`,
  price: id * 10,
  day: '2026-12-31',
  paid: id % 2 === 0,
  state: 'new',
}));
const FIELD_TYPES = [
  ...['text', 'email', 'textarea', 'password', 'number', 'otp', 'phone', 'country', 'currency'],
  ...['date', 'time', 'color', 'file', 'checkbox', 'switch', 'slider', 'knob', 'rating'],
];
const FIELDS = [
  ...FIELD_TYPES.map((type) => ({ type, name: type, label: type, required: true })),
  { type: 'mask', name: 'mask', label: 'mask', mask: '99/99' },
  ...['autocomplete', 'select', 'radio', 'selectbutton'].map((type) => ({
    type,
    name: type,
    label: type,
    options: ['One', 'Two'],
  })),
];

const one = (template, props = {}) => [{ template, props }];

export const CASES = {
  AccordionComponent: one(
    '<m-accordion><m-accordion-item title="A" open>One</m-accordion-item><m-accordion-item title="B">Two</m-accordion-item></m-accordion>',
  ),
  AutocompleteComponent: one(
    '<m-autocomplete optionLabel="label" [options]="options" value="One" />',
    {
      options: OPTIONS,
    },
  ),
  AvatarGroupComponent: one(
    '<m-avatar-group [extra]="3"><m-avatar name="Ann Lee" /><m-avatar name="Bob" /></m-avatar-group>',
  ),
  BadgeComponent: one('<m-badge [value]="120" [max]="99"><m-avatar name="Ann" /></m-badge>'),
  BottomDrawerComponent: [
    ...one('<m-bottom-drawer ariaLabel="Cart"><p>Content</p></m-bottom-drawer>'),
    ...one(
      '<m-bottom-drawer ariaLabel="Cart" [mobileOnly]="true"><p>Content</p></m-bottom-drawer>',
    ),
  ],
  BreadcrumbComponent: one('<m-breadcrumb [items]="items" [max]="2" />', { items: LINKS }),
  ButtonComponent: one(
    '<m-button icon="mi mi-tick">Save</m-button><m-button href="/" loading>Go</m-button>',
  ),
  CardComponent: one('<m-card title="Card"><p>Content</p><p cardFooter>Footer</p></m-card>'),
  CarouselComponent: one(
    '<m-carousel ariaLabel="News" [numVisible]="2" [autoplay]="3000" loop><m-carousel-item>1</m-carousel-item><m-carousel-item>2</m-carousel-item><m-carousel-item>3</m-carousel-item></m-carousel>',
  ),
  ColorPickerComponent: one('<m-color-picker value="#1e90ff" alpha showClear />'),
  ConfirmDialogComponent: [
    {
      template: '<m-confirm-dialog />',
      setup: ({ ConfirmService }, inject) => void inject(ConfirmService).confirmDelete('Sure?'),
    },
  ],
  CountryComponent: one('<m-country code="tn" />'),
  CountrySelectComponent: one('<m-country-select value="tn" />'),
  CurrencyComponent: one('<m-currency code="TND" showCode />'),
  CurrencySelectComponent: one('<m-currency-select value="TND" />'),
  DatepickerComponent: one(
    '<m-datepicker value="2026-12-31" /><m-datepicker range min="2026-12-01" />',
  ),
  DialogComponent: one(
    '<m-dialog header="Title" [open]="true"><p>Content</p><p dialogFooter>Footer</p></m-dialog>',
  ),
  DrawerComponent: one('<m-drawer ariaLabel="Cart"><p>Content</p></m-drawer>'),
  DynamicFormComponent: one('<m-dynamic-form [fields]="fields" />', { fields: FIELDS }),
  EditableTableComponent: one(
    '<m-editable-table [config]="columns" [data]="rows" paginator [rows]="5" /><m-editable-table editMode="row" [config]="columns" [data]="rows" />',
    { columns: COLUMNS, rows: ROWS },
  ),
  EmptyComponent: one('<m-empty title="Nothing" description="Yet" buttonLabel="Add" />'),
  HeaderNavComponent: one('<m-header-nav [items]="items" active="Home" />', { items: LINKS }),
  IconComponent: one('<m-icon icon="mi mi-tick" severity="success" />'),
  InputMaskComponent: one('<m-input-mask mask="99/99/9999" value="31/12/2026" />'),
  InputNumberComponent: one('<m-input-number prefix="$" showArrows [min]="0" />'),
  LoaderMaskComponent: [
    {
      template: '<m-loader-mask text="Wait" />',
      setup: ({ LoaderService }, inject) => inject(LoaderService).show(),
    },
  ],
  MenuComponent: one(
    '<m-button [mMenuTrigger]="menu">Menu</m-button><m-menu #menu [items]="items" />',
    {
      items: LINKS,
    },
  ),
  MenuPanelComponent: one('<m-menu-panel [items]="items" />', { items: LINKS }),
  MeterGroupComponent: one('<m-meter-group label="Disk" [items]="items" />', {
    items: [{ label: 'Photos', value: 20 }],
  }),
  NavTabsComponent: one(
    '<m-nav-tabs ariaLabel="Tabs"><m-nav-tab label="A">One</m-nav-tab><m-nav-tab label="B" badge="3">Two</m-nav-tab></m-nav-tabs>',
  ),
  OrganizationComponent: one('<m-organization [nodes]="nodes" selectable />', { nodes: TREE }),
  PaginatorComponent: one(
    '<m-paginator [totalRecords]="200" [rows]="10" [rowsPerPageOptions]="[10, 20]" showJumpToPageInput />',
  ),
  PanelComponent: one('<m-panel label="Panel" collapsible><p>Content</p></m-panel>'),
  PhoneInputComponent: one('<m-phone-input value="+21620123456" />'),
  PickListComponent: one('<m-pick-list [source]="source" [target]="target" />', {
    source: ['One', 'Two'],
    target: ['Three'],
  }),
  ProgressBarComponent: one('<m-progress-bar [value]="40" /><m-progress-bar indeterminate />'),
  RatingStarsComponent: one(
    '<m-rating-stars [value]="3.5" showValue /><m-rating-stars editable [value]="2" />',
  ),
  SelectButtonComponent: one('<m-selectbutton [options]="options" value="one" />', {
    options: OPTIONS,
  }),
  SelectComponent: one(
    '<m-select [options]="options" optionLabel="label" optionValue="value" filter /><m-select multiple [options]="options" optionLabel="label" />',
    { options: OPTIONS },
  ),
  SidebarComponent: one(
    '<m-sidebar [items]="items" showSearch iconTile /><m-sidebar [items]="items" collapsed />',
    { items: LINKS },
  ),
  SplitterComponent: one(
    '<m-splitter><m-splitter-panel [size]="30">A</m-splitter-panel><m-splitter-panel>B</m-splitter-panel></m-splitter>',
  ),
  StepperComponent: one(
    '<m-stepper><m-step label="Cart">One</m-step><m-step label="Pay">Two</m-step></m-stepper>',
  ),
  TableComponent: one(
    `<m-table [config]="columns" [data]="rows" paginator selectionMode="multiple" resizableColumns reorderableRows reorderableColumns />
     <m-table [config]="columns" [data]="rows" scrollHeight="200px" virtualScroll />
     <m-table [config]="columns" [data]="[]" loading />`,
    { columns: COLUMNS, rows: ROWS },
  ),
  TimelineComponent: one('<m-timeline [items]="items" align="alternate" />', {
    items: [{ title: 'Ordered', date: 'Monday' }, { title: 'Sent' }],
  }),
  TimepickerComponent: one('<m-timepicker value="14:30" hourFormat="12" showClear />'),
  ToastComponent: [
    {
      template: '<m-toast />',
      setup: ({ ToastService }, inject) =>
        inject(ToastService).show({ type: 'success', title: 'Saved', message: 'All good' }),
    },
  ],
  TooltipComponent: one('<m-button mTooltip="Help">Hover</m-button><m-tooltip content="Help" />'),
  TreeComponent: one(
    '<m-tree [nodes]="nodes" [expandedKeys]="[\'a\']" selectionMode="checkbox" />',
    {
      nodes: TREE,
    },
  ),
};

// Only work inside another component, rendered with it
export const CHILDREN = {
  AccordionItemComponent: 'AccordionComponent',
  CarouselItemComponent: 'CarouselComponent',
  NavTabComponent: 'NavTabsComponent',
  SplitterPanelComponent: 'SplitterComponent',
  StepComponent: 'StepperComponent',
};
