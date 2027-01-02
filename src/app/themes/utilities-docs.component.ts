import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  signal,
} from '@angular/core';
import { CodeComponent } from '../introduction/code.component';

// What shows the effect of a class: a box, a text, or numbered items in a container / as one item
type Demo = 'box' | 'padding' | 'border' | 'text' | 'container' | 'item';

interface Group {
  title: string;
  text?: string;
  demo: Demo;
  // Class -> its token, or what it does
  classes: readonly (readonly [name: string, detail: string])[];
  // Classes added around the sample to make the effect visible
  context?: (name: string) => string;
  items?: number;
  wide?: boolean;
}

interface Page {
  title: string;
  text: string;
  code: string;
  // Tokens of the block on top. Default: the ones of the classes below
  tokens?: readonly string[];
  groups: readonly Group[];
}

const SHADES = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
const SIZES = ['xs', 'sm', 'md', 'lg', 'xl', 'xxl'];

const steps = (prefix: string) =>
  ['0', ...SIZES].map(
    (size, step) => [`${prefix}-${step}`, step ? `--m-spacing-${size}` : '0'] as const,
  );
const named = (names: string, detail = '') => names.split(' ').map((name) => [name, detail] as const);

function colors(prefix: string, demo: Demo, context?: Group['context']): Group[] {
  const primary = prefix === 'text' ? '--m-primary-text-color' : '--m-primary-color';
  return [
    {
      title: 'Surface',
      demo,
      context,
      classes: [0, ...SHADES].map((shade) => [`${prefix}-${shade}`, `--m-surface-${shade}`]),
    },
    {
      title: 'Primary',
      demo,
      context,
      classes: [
        [`${prefix}-primary`, primary],
        ...SHADES.map(
          (shade) => [`${prefix}-primary-${shade}`, `--m-primary-${shade}`] as const,
        ),
      ],
    },
    {
      title: 'On hover',
      text: `Put hover: before any ${prefix}-* color class. Point at a sample to see it. It does nothing on touch screens, where the hover would stay after a tap.`,
      demo,
      wide: true,
      // A background to start from, or the box is invisible until the hover
      context: () => (prefix === 'bg' ? 'bg-100' : ''),
      classes: [
        [`hover:${prefix}-300`, '--m-surface-300'],
        [`hover:${prefix}-primary`, primary],
        [`hover:${prefix}-primary-300`, '--m-primary-300'],
      ],
    },
  ];
}

// The light shades are only readable on a dark background (both are reversed in dark mode)
const textBackground = (name: string) => (Number(name.match(/\d+$/)?.[0] ?? 500) < 500 ? 'bg-900' : '');

const PAGES = {
  spacing: {
    title: 'Spacing',
    text: 'm (margin) or p (padding), then the side, then the step. Change a --m-spacing-* token in :root and every class that uses it follows.',
    code: `<div class="p-3 mb-2">...</div>
<div class="px-4 py-2">...</div>
<div class="flex gap-2">...</div>`,
    groups: [
      { title: 'Steps', text: 'The tinted area is the padding.', demo: 'padding', classes: steps('p') },
      {
        title: 'Sides',
        text: 'Same letters for the margins: mt-3, mx-3... Start and end are left and right, swapped in right-to-left pages.',
        demo: 'padding',
        classes: [
          ['p-3', 'all sides'],
          ['pt-3', 'top'],
          ['pb-3', 'bottom'],
          ['ps-3', 'start'],
          ['pe-3', 'end'],
          ['px-3', 'start and end'],
          ['py-3', 'top and bottom'],
        ],
      },
      {
        title: 'Auto margins',
        text: 'They push an item away in a flex container. Also m-auto, mt-auto, mb-auto and my-auto.',
        demo: 'item',
        items: 2,
        wide: true,
        context: () => 'flex',
        classes: [
          ['ms-auto', 'to the end'],
          ['me-auto', 'pushes the next ones'],
          ['mx-auto', 'centered in the free space'],
        ],
      },
      {
        title: 'Gap',
        text: 'The space between the items of a flex or grid container.',
        demo: 'container',
        items: 2,
        context: () => 'flex',
        classes: steps('gap'),
      },
    ],
  },
  layout: {
    title: 'Flex and grid',
    text: 'Add gap-0 to gap-6 for the space between the items. An element with the hidden attribute stays hidden.',
    tokens: SIZES.map((size) => `--m-spacing-${size}`),
    code: `<div class="flex items-center justify-between gap-2">...</div>

<div class="grid grid-cols-3 gap-3">
  <div class="col-span-2">...</div>
  <div>...</div>
</div>`,
    groups: [
      {
        title: 'Display',
        demo: 'container',
        context: () => 'gap-1',
        classes: named('flex inline-flex grid inline-grid'),
      },
      {
        title: 'Direction',
        demo: 'container',
        context: () => 'flex gap-1',
        classes: named('flex-row flex-row-reverse flex-col flex-col-reverse'),
      },
      {
        title: 'Wrapping',
        demo: 'container',
        items: 9,
        context: () => 'flex gap-1',
        classes: named('flex-nowrap flex-wrap flex-wrap-reverse'),
      },
      {
        title: 'Main axis',
        demo: 'container',
        wide: true,
        context: () => 'flex gap-1',
        classes: named(
          'justify-start justify-center justify-end justify-between justify-around justify-evenly',
        ),
      },
      {
        title: 'Cross axis',
        text: 'Also items-baseline.',
        demo: 'container',
        context: () => 'flex gap-1 tall',
        classes: named('items-start items-center items-end items-stretch'),
      },
      {
        title: 'Wrapped lines',
        text: 'Also content-around, content-evenly and content-stretch.',
        demo: 'container',
        items: 9,
        context: () => 'flex flex-wrap gap-1 taller',
        classes: named('content-start content-center content-end content-between'),
      },
      {
        title: 'One item on the cross axis',
        text: 'On the item. Also self-auto and self-baseline.',
        demo: 'item',
        context: () => 'flex gap-1 tall',
        classes: named('self-start self-center self-end self-stretch'),
      },
      {
        title: 'Size of a flex item',
        text: 'On the item. Also grow-0 and shrink-1.',
        demo: 'item',
        context: () => 'flex gap-1',
        classes: [
          ['flex-1', 'takes the free space, from 0'],
          ['flex-auto', 'takes the free space, from its size'],
          ['flex-none', 'keeps its size'],
          ['grow-1', 'can grow'],
          ['shrink-0', 'cannot shrink'],
        ],
      },
      {
        title: 'Grid columns',
        text: 'Equal columns, from grid-cols-1 to grid-cols-12.',
        demo: 'container',
        items: 6,
        context: () => 'grid gap-1',
        classes: named('grid-cols-1 grid-cols-2 grid-cols-3 grid-cols-4 grid-cols-6'),
      },
      {
        title: 'Columns taken by an item',
        text: 'On the item, from col-span-1 to col-span-12.',
        demo: 'item',
        items: 4,
        context: () => 'grid grid-cols-4 gap-1',
        classes: named('col-span-1 col-span-2 col-span-3 col-span-full'),
      },
      {
        title: 'Rows',
        text: 'grid-rows-1 to grid-rows-6 on the container, row-span-1 to row-span-6 or row-span-full on the item. Here the grid has 3 rows.',
        demo: 'item',
        items: 4,
        context: () => 'grid grid-cols-3 grid-rows-3 gap-1',
        classes: named('row-span-1 row-span-2 row-span-full'),
      },
    ],
  },
  fontSizes: {
    title: 'Font sizes',
    text: 'In rem, so they follow the font size set in the browser. Change a --m-font-size-* token in :root to change the scale.',
    code: `<p class="text-sm text-500">...</p>`,
    groups: [
      {
        title: 'Sizes',
        demo: 'text',
        classes: SIZES.map((size) => [`text-${size}`, `--m-font-size-${size}`]),
      },
    ],
  },
  fontWeights: {
    title: 'Font weights',
    text: 'The six weights of the Montserrat font that comes with the library. Change a --m-font-weight-* token in :root and its class follows.',
    code: `<p class="text-lg font-bold">...</p>`,
    groups: [
      {
        title: 'Weights',
        demo: 'text',
        classes: ['normal', 'medium', 'semibold', 'bold', 'extrabold', 'black'].map((weight) => [
          `font-${weight}`,
          `--m-font-weight-${weight}`,
        ]),
      },
    ],
  },
  textColors: {
    title: 'Text colors',
    text: 'They follow the selected colors. The shades are reversed in dark mode, so text-700 stays readable in both modes. The samples below 500 are on bg-900.',
    code: `<p class="text-700">...</p>
<a class="text-primary-700 hover:text-primary-900">...</a>`,
    groups: colors('text', 'text', textBackground),
  },
  backgrounds: {
    title: 'Background colors',
    text: 'They follow the selected colors and are reversed in dark mode. They do not change the text color: on bg-primary, use color: var(--m-primary-contrast-color).',
    code: `<div class="bg-100 text-700 p-3">...</div>
<button class="bg-50 hover:bg-100">...</button>`,
    groups: colors('bg', 'box', () => 'outlined'),
  },
  borders: {
    title: 'Border colors',
    text: 'border-[1px] adds the border, and a color class like border-300 sets its color. A color class alone shows nothing on an element without a border. border-0 is the --m-surface-0 color: border-[0px] removes the border.',
    code: `<div class="border-[1px] border-50">...</div>
<div class="border-[2px] border-300 hover:border-primary">...</div>`,
    groups: [
      {
        title: 'Width',
        text: 'A solid border on the 4 sides, from border-[0px] to border-[8px]. Without a color class, its color is --m-global-border-color.',
        demo: 'border',
        classes: [0, 1, 2, 3, 4, 8].map((width) => [
          `border-[${width}px]`,
          width ? '' : 'no border',
        ]),
      },
      ...colors('border', 'border'),
    ],
  },
  radius: {
    title: 'Border radius',
    text: 'radius-card, radius-button and radius-input follow the radius of these components. Change their token in :root to round the components and the classes together.',
    code: `<div class="radius-md">...</div>
<img class="radius-t-card" src="..." alt="..." />

:root {
  --m-card-radius: var(--m-radius-lg);
}`,
    groups: [
      {
        title: 'Sizes',
        demo: 'box',
        context: () => 'bg-primary-200',
        classes: [
          ['radius-0', '0'],
          ...[...SIZES, 'full'].map((size) => [`radius-${size}`, `--m-radius-${size}`] as const),
          ['radius-circle', '50%'],
        ],
      },
      {
        title: 'Same as the components',
        demo: 'box',
        context: () => 'bg-primary-200',
        classes: ['card', 'button', 'input'].map((name) => [`radius-${name}`, `--m-${name}-radius`]),
      },
      {
        title: 'One side',
        text: 'With every size and component name, but not circle. Start and end follow right-to-left pages.',
        demo: 'box',
        context: () => 'bg-primary-200',
        classes: [
          ['radius-t-xl', 'top'],
          ['radius-b-xl', 'bottom'],
          ['radius-s-xl', 'start'],
          ['radius-e-xl', 'end'],
        ],
      },
      {
        title: 'One corner',
        text: 'With the same names as the sides. Left and right stay the same in right-to-left pages.',
        demo: 'box',
        context: () => 'bg-primary-200',
        classes: [
          ['radius-tl-xl', 'top left'],
          ['radius-tr-xl', 'top right'],
          ['radius-bl-xl', 'bottom left'],
          ['radius-br-xl', 'bottom right'],
        ],
      },
    ],
  },
} satisfies Record<string, Page>;

export type UtilitiesPage = keyof typeof PAGES;

// Theme pages of Storybook: every utility class with a sample. Click a class to copy it.
@Component({
  selector: 'story-utilities',
  imports: [CodeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1>{{ content().title }}</h1>
    <p>{{ content().text }}</p>
    <story-code class="tokens" file="Tokens" [code]="tokens()" />
    <story-code file="Example" [code]="content().code" />
    <p class="hint" role="status">
      {{ copied() ? copied() + ' copied' : 'Click a class to copy it.' }}
    </p>
    @for (group of content().groups; track group.title) {
      <section>
        <h2>{{ group.title }}</h2>
        @if (group.text) {
          <p>{{ group.text }}</p>
        }
        <ul [class.wide]="group.wide">
          @for (item of group.classes; track item[0]) {
            @let name = item[0];
            @let context = group.context?.(name) ?? '';
            <li>
              <div class="stage">
                @switch (group.demo) {
                  @case ('box') {
                    <div class="sample box {{ context }} {{ name }}"></div>
                  }
                  @case ('border') {
                    <div class="sample box line {{ name }}"></div>
                  }
                  @case ('padding') {
                    <div class="sample padding {{ name }}"><span class="block"></span></div>
                  }
                  @case ('text') {
                    <div class="sample text {{ context }}"><span class="{{ name }}">Marauder</span></div>
                  }
                  @case ('container') {
                    <div class="sample items {{ context }} {{ name }}">
                      @for (number of numbers(group.items); track number) {
                        <span class="block">{{ number }}</span>
                      }
                    </div>
                  }
                  @case ('item') {
                    <div class="sample items {{ context }}">
                      @for (number of numbers(group.items); track number) {
                        <span class="block {{ number === 1 ? 'target ' + name : '' }}">{{ number }}</span>
                      }
                    </div>
                  }
                }
              </div>
              <button type="button" [attr.aria-label]="'Copy ' + name" (click)="copy(name)">
                <code>{{ name }}</code>
              </button>
              @if (item[1]) {
                <small>{{ item[1] }}{{ value(item[1]) }}</small>
              }
            </li>
          }
        </ul>
      </section>
    }
  `,
  styles: `
    :host {
      display: block;
      max-width: 1100px;
    }
    h1 {
      margin-bottom: 8px;
      font-size: 28px;
      font-weight: 700;
    }
    h2 {
      margin-bottom: 4px;
      font-size: 18px;
      font-weight: 700;
    }
    p {
      max-width: 75ch;
      margin-bottom: 16px;
      font-size: 14px;
    }
    .tokens {
      margin-bottom: 16px;
    }
    .hint {
      margin: 12px 0 0;
      color: var(--m-surface-600);
      font-size: 13px;
    }
    section {
      margin-top: 32px;
    }
    ul {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 170px), 1fr));
      gap: 16px;
      margin-top: 12px;
      list-style: none;
    }
    ul.wide {
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr));
    }
    li {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      min-width: 0;
    }
    .stage {
      display: flex;
      align-items: center;
      justify-content: center;
      box-sizing: border-box;
      width: 100%;
      flex: 1;
      min-height: 88px;
      padding: 12px;
      overflow: hidden;
      border: var(--m-global-border);
    }
    .box {
      width: 64px;
      height: 64px;
    }
    .outlined {
      outline: var(--m-global-border);
    }
    .line {
      box-sizing: border-box;
      border: 3px solid var(--m-surface-200);
    }
    .padding {
      background: var(--m-primary-200);
    }
    .padding .block {
      display: block;
    }
    .text {
      padding: 6px 10px;
    }
    .items {
      width: 100%;
    }
    .inline-flex,
    .inline-grid {
      width: auto;
    }
    .tall {
      height: 72px;
    }
    .taller {
      height: 120px;
    }
    .block {
      box-sizing: border-box;
      min-width: 24px;
      min-height: 24px;
      padding: 2px 6px;
      background: var(--m-surface-200);
      color: var(--m-surface-900);
      font-size: 12px;
      line-height: 20px;
      text-align: center;
    }
    .target {
      background: var(--m-primary-200);
    }
    button {
      max-width: 100%;
      margin-top: 6px;
      padding: 2px 0;
      border: 0;
      background: none;
      color: var(--m-surface-900);
      text-align: start;
    }
    button:hover {
      text-decoration: underline;
    }
    button:focus-visible {
      outline: 2px solid var(--m-primary-color);
      outline-offset: 2px;
    }
    code {
      color: inherit;
      font-family: ui-monospace, 'Cascadia Code', Menlo, Consolas, monospace;
      font-size: 13px;
      font-weight: 600;
      overflow-wrap: anywhere;
    }
    small {
      color: var(--m-surface-600);
      font-size: 12px;
      overflow-wrap: anywhere;
    }
  `,
})
export class UtilitiesDocsComponent {
  readonly page = input.required<UtilitiesPage>();

  protected readonly content = computed<Page>(() => PAGES[this.page()]);
  protected readonly copied = signal('');

  // The theme picked in the toolbar changes the attributes of <html>, and the values with them
  private readonly theme = signal(0);
  protected readonly tokens = computed(() => {
    const { tokens, groups } = this.content();
    const used = groups.flatMap((group) => group.classes.map(([, detail]) => detail));
    const names = tokens ?? used.filter((detail) => detail.startsWith('--'));
    return [...new Set(names)].map((name) => `${name}: ${this.read(name)};`).join('\n');
  });

  constructor() {
    const observer = new MutationObserver(() => this.theme.update((count) => count + 1));
    observer.observe(document.documentElement, {
      attributeFilter: ['class', 'data-primary', 'data-surface'],
    });
    inject(DestroyRef).onDestroy(() => observer.disconnect());
  }

  protected numbers(count = 3) {
    return Array.from({ length: count }, (_, index) => index + 1);
  }

  // Read from the page, so that it is always the real value
  private read(token: string) {
    this.theme();
    return getComputedStyle(document.documentElement).getPropertyValue(token).trim();
  }

  // Shown next to the class, for the tokens that are not colors
  protected value(token: string) {
    if (!/^--m-(spacing|font-size|font-weight|radius|\w+-radius)/.test(token)) return '';
    return `: ${this.read(token)}`;
  }

  protected async copy(name: string) {
    await navigator.clipboard?.writeText(name);
    this.copied.set(name);
  }
}
