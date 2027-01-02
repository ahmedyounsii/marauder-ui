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
  { field: 'price', title: 'Price', type: 'currency', currency: 'EUR', editor: true, total: 'sum' },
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

const IMAGES = [
  { src: '/one.jpg', alt: 'One', caption: 'First' },
  { src: '/two.jpg', alt: 'Two' },
];

const CHART = {
  title: 'Sales',
  labels: ['Jan', 'Feb', 'Mar'],
  series: [
    { name: 'Shop', data: [10, 25, null] },
    { name: 'Web', data: [5, -8, 30] },
  ],
};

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
  BarChartComponent: one(
    '<m-bar-chart [config]="config" /><m-bar-chart [config]="stacked" /><m-bar-chart [config]="{ labels: [], series: [] }" />',
    { config: CHART, stacked: { ...CHART, stacked: true, horizontal: true, showValues: true } },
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
  CascadeSelectComponent: one('<m-cascade-select [options]="options" value="b" showClear />', {
    options: [{ value: 'a', label: 'A', children: [{ value: 'b', label: 'B' }] }],
  }),
  ColorPickerComponent: one('<m-color-picker value="#1e90ff" alpha showClear />'),
  CommandPaletteComponent: one('<m-command-palette [items]="items" [open]="true" />', {
    items: [{ label: 'Orders', group: 'Pages', shortcut: 'Ctrl+O' }, { label: 'Export' }],
  }),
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
    '<m-datepicker value="2026-12-31" /><m-datepicker range min="2026-12-01" /><m-datepicker showTime value="2026-12-31T14:30" /><m-datepicker multiple />',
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
  FileUploadComponent: one('<m-file-upload multiple url="/files" />'),
  GalleryComponent: one(
    '<m-gallery [images]="images" /><m-gallery [images]="images" layout="grid" />',
    { images: IMAGES },
  ),
  HeaderNavComponent: one('<m-header-nav [items]="items" active="Home" />', { items: LINKS }),
  IconComponent: one('<m-icon icon="mi mi-tick" severity="success" />'),
  ImageComponent: one('<m-image src="/one.jpg" alt="One" caption="First" preview />'),
  ImageViewerComponent: one('<m-image-viewer [images]="images" [open]="true" />', {
    images: IMAGES,
  }),
  InputChipsComponent: one('<m-input-chips [value]="[\'one\', \'two\']" ariaLabel="Tags" />'),
  InputMaskComponent: one('<m-input-mask mask="99/99/9999" value="31/12/2026" />'),
  InputNumberComponent: one('<m-input-number prefix="$" showArrows [min]="0" />'),
  LineChartComponent: one('<m-line-chart [config]="config" />', {
    config: { ...CHART, smooth: true, area: true, points: true },
  }),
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
  PieChartComponent: one('<m-pie-chart [config]="config" />', {
    config: {
      donut: true,
      showTotal: true,
      data: [
        { label: 'One', value: 20 },
        { label: 'Two', value: 5 },
      ],
    },
  }),
  PickListComponent: one('<m-pick-list [source]="source" [target]="target" />', {
    source: ['One', 'Two'],
    target: ['Three'],
  }),
  ProgressBarComponent: one('<m-progress-bar [value]="40" /><m-progress-bar indeterminate />'),
  RatingStarsComponent: one(
    '<m-rating-stars [value]="3.5" showValue /><m-rating-stars editable [value]="2" />',
  ),
  ScreenDisplayComponent: one(
    '<m-screen-display [layout]="layout"><b displayHeader>Title</b><m-screen-display-row [breakpoints]="{ md: 1400 }"><m-screen-display-widget key="a" cols="col-6"><m-card title="A">One</m-card></m-screen-display-widget><m-screen-display-widget key="b" cols="col-6">Two</m-screen-display-widget></m-screen-display-row><m-screen-display-row><m-screen-display-widget key="c">Three</m-screen-display-widget></m-screen-display-row></m-screen-display>',
    { layout: [
        { widgets: [{ key: 'c', cols: 'col-12' }] },
        { key: 'row-1', widgets: [{ key: 'b', cols: 'col-4' }] },
      ] },
  ),
  SelectButtonComponent: one('<m-selectbutton [options]="options" value="one" />', {
    options: OPTIONS,
  }),
  SelectComponent: one(
    '<m-select [options]="options" optionLabel="label" optionValue="value" filter /><m-select multiple [options]="options" optionLabel="label" /><m-select virtualScroll optionGroup="value" [options]="options" optionLabel="label" />',
    { options: OPTIONS },
  ),
  SidebarComponent: one(
    '<m-sidebar [items]="items" showSearch iconTile /><m-sidebar [items]="items" collapsed />',
    { items: LINKS },
  ),
  SpeedDialComponent: one('<m-speed-dial [items]="items" [open]="true" />', {
    items: [{ label: 'Add', icon: 'mi mi-add' }],
  }),
  SplitterComponent: one(
    '<m-splitter><m-splitter-panel [size]="30">A</m-splitter-panel><m-splitter-panel>B</m-splitter-panel></m-splitter>',
  ),
  StepperComponent: one(
    '<m-stepper><m-step label="Cart">One</m-step><m-step label="Pay">Two</m-step></m-stepper>',
  ),
  TableComponent: one(
    `<m-table [config]="columns" [data]="rows" paginator selectionMode="multiple" resizableColumns reorderableRows reorderableColumns />
     <m-table [config]="columns" [data]="rows" scrollHeight="200px" virtualScroll />
     <m-table [config]="columns" [data]="rows" groupBy="state" groupTotals [totals]="{ price: 90 }" columnChooser stateKey="ssr" />
     <m-table [config]="columns" [data]="[]" loading />`,
    { columns: COLUMNS, rows: ROWS },
  ),
  ThemePanelComponent: [
    { template: '<m-theme-panel />', theme: { primary: '#7c3aed', mode: 'dark' } },
    { template: '<m-theme-panel />' },
    { template: '<m-theme-panel />', theme: { primary: '#0ea5e9', surface: 'slate' } },
  ],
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
  TreeSelectComponent: one(
    '<m-tree-select [nodes]="nodes" value="b" /><m-tree-select [nodes]="nodes" selectionMode="checkbox" [value]="[\'c\']" filter />',
    { nodes: TREE },
  ),
  TreeTableComponent: one(
    '<m-tree-table [config]="columns" [nodes]="nodes" [expandedKeys]="[\'a\']" selectionMode="checkbox" />',
    {
      columns: COLUMNS,
      nodes: [{ key: 'a', data: ROWS[0], children: [{ key: 'b', data: ROWS[1] }] }],
    },
  ),
  TreeComponent: one(
    '<m-tree [nodes]="nodes" [expandedKeys]="[\'a\']" selectionMode="checkbox" filter reorderable />',
    {
      nodes: TREE,
    },
  ),
};

// Only work inside another component, rendered with it
export const CHILDREN = {
  AccordionItemComponent: 'AccordionComponent',
  CarouselItemComponent: 'CarouselComponent',
  ChartAxesComponent: 'BarChartComponent',
  ChartFrameComponent: 'BarChartComponent',
  NavTabComponent: 'NavTabsComponent',
  ScreenDisplayEditorComponent: 'ScreenDisplayComponent',
  ScreenDisplayRowComponent: 'ScreenDisplayComponent',
  ScreenDisplayWidgetComponent: 'ScreenDisplayComponent',
  SplitterPanelComponent: 'SplitterComponent',
  StepComponent: 'StepperComponent',
};
