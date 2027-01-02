import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  input,
  signal,
  viewChild,
} from '@angular/core';

type Token = { text: string; kind: 'comment' | 'string' | 'keyword' | '' };

const TOKENS =
  /(?<comment>\/\/.*)|(?<string>'[^'\n]*'|"[^"\n]*")|(?<keyword>\b(?:import|from|export|const|class|readonly)\b|@\w+(?=\())/g;

function tokenize(code: string): Token[] {
  const tokens: Token[] = [];
  let end = 0;
  for (const match of code.matchAll(TOKENS)) {
    const { comment, string } = match.groups!;
    tokens.push({ text: code.slice(end, match.index), kind: '' });
    tokens.push({ text: match[0], kind: comment ? 'comment' : string ? 'string' : 'keyword' });
    end = match.index + match[0].length;
  }
  return [...tokens, { text: code.slice(end), kind: '' }];
}

// Code with the name of its file and a copy button, for the introduction page
@Component({
  selector: 'story-code',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="bar">
      <span>{{ file() }}</span>
      <button type="button" [attr.aria-label]="'Copy ' + file()" (click)="copy()">
        <i class="mi" [class]="state() === 'copied' ? 'mi-tick' : 'mi-copy'" aria-hidden="true"></i>
        {{ state() === 'copied' ? 'Copied' : 'Copy' }}
      </button>
    </div>
    <!-- tabindex: a long line scrolls sideways, also with the keyboard -->
    <pre tabindex="0" role="group" [attr.aria-label]="file()"><code #source>@for (token of tokens(); track $index) {<span [class]="token.kind">{{ token.text }}</span>}</code></pre>
    <span class="status" role="status">{{ message() }}</span>
  `,
  styles: `
    :host {
      position: relative;
      display: block;
      min-width: 0;
      border: var(--m-global-border);
      background: var(--m-surface-50);
    }
    .bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding-left: 16px;
      border-bottom: var(--m-global-border);
      color: var(--m-surface-600);
      font-size: 13px;
    }
    button {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      min-height: 40px;
      padding: 0 16px;
      border: 0;
      background: none;
      color: var(--m-surface-700);
      font: inherit;
      font-weight: 600;
    }
    button:hover {
      background: var(--m-surface-100);
      color: var(--m-surface-900);
    }
    button:focus-visible,
    pre:focus-visible {
      outline: 2px solid var(--m-primary-color);
      outline-offset: -2px;
    }
    pre {
      margin: 0;
      padding: 16px;
      overflow-x: auto;
      color: var(--m-surface-800);
      font-size: 13px;
      line-height: 1.7;
      tab-size: 2;
    }
    code {
      color: inherit;
      font-family: ui-monospace, 'Cascadia Code', Menlo, Consolas, monospace;
      font-size: inherit;
    }
    .comment {
      color: var(--m-surface-600);
    }
    .string {
      color: var(--m-primary-700);
    }
    .keyword {
      font-weight: 700;
    }
    .status {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
    }
  `,
})
export class CodeComponent {
  readonly code = input.required<string>();
  readonly file = input.required<string>();

  protected readonly tokens = computed(() => tokenize(this.code()));
  protected readonly state = signal<'idle' | 'copied' | 'failed'>('idle');
  protected readonly message = computed(
    () =>
      ({ idle: '', copied: 'Copied', failed: 'Code selected, press Ctrl+C to copy it' })[
        this.state()
      ],
  );
  private readonly source = viewChild.required<ElementRef<HTMLElement>>('source');
  private timer?: ReturnType<typeof setTimeout>;

  protected async copy() {
    clearTimeout(this.timer);
    try {
      await navigator.clipboard.writeText(this.code());
      this.state.set('copied');
    } catch {
      // Clipboard refused by the browser: select the code, ready for Ctrl+C
      getSelection()?.selectAllChildren(this.source().nativeElement);
      this.state.set('failed');
    }
    this.timer = setTimeout(() => this.state.set('idle'), 2000);
  }
}
