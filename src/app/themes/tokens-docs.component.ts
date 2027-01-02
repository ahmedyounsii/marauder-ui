import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { SearchInputComponent } from '../components/search-input/search-input.component';
import { CodeComponent } from '../introduction/code.component';
import groups from './tokens.json';

interface Token {
  name: string;
  value: string;
  comment?: string;
  // Other values, by class or attribute of the component: { '.sm': '16px' }
  states?: Record<string, string>;
}

// The type of the JSON has one shape for each list of states
const GROUPS = groups as unknown as readonly { name: string; tokens: readonly Token[] }[];

const text = ({ name, value, comment, states }: Token) =>
  [name, value, comment, ...Object.entries(states ?? {}).flat()].join(' ').toLowerCase();

// Theme page of Storybook: the CSS variables of every component, with a search. Written by
// scripts/build-tokens.mjs. Click a variable to copy it
@Component({
  selector: 'story-tokens',
  imports: [CodeComponent, SearchInputComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1>Component tokens</h1>
    <p>
      CSS variables of the components, with their default values. Set them on the tag of a
      component, everywhere or in one place. The ones of :root are shared: set them on :root.
    </p>
    <story-code file="styles.css" [code]="example" />
    <div class="search">
      <m-search-input placeholder="Search a component, a variable, a value" [(value)]="search" />
      <span role="status">{{ copied() ? copied() + ' copied' : count() + ' variables' }}</span>
    </div>
    @for (group of shown(); track group.name) {
      <section>
        <h2>{{ group.name }}</h2>
        <!-- tabindex: a small screen scrolls it sideways, also with the keyboard -->
        <div class="scroll" tabindex="0" role="region" [attr.aria-label]="group.name">
          <table>
            <thead>
              <tr>
                <th scope="col">Variable</th>
                <th scope="col">Default</th>
                <th scope="col">About</th>
              </tr>
            </thead>
            <tbody>
              @for (token of group.tokens; track token.name) {
                <tr>
                  <td>
                    <button
                      type="button"
                      [attr.aria-label]="'Copy ' + token.name"
                      (click)="copy(token.name)"
                    >
                      <code>{{ token.name }}</code>
                    </button>
                  </td>
                  <td>
                    <code>{{ token.value || 'none' }}</code>
                    @for (state of states(token); track state[0]) {
                      <small>
                        <code>{{ state[0] }}</code>: <code>{{ state[1] }}</code>
                      </small>
                    }
                  </td>
                  <td>{{ token.comment }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </section>
    } @empty {
      <p>No variable matches.</p>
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
    .search {
      position: sticky;
      top: 0;
      z-index: 1;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 12px;
      padding: 12px 0;
      background: var(--m-surface-0);
      font-size: 13px;
    }
    m-search-input {
      width: min(100%, 360px);
    }
    section {
      margin-top: 24px;
    }
    .scroll {
      overflow-x: auto;
    }
    table {
      width: 100%;
      min-width: 720px;
      table-layout: fixed;
      border-collapse: collapse;
      font-size: 13px;
    }
    th,
    td {
      padding: 6px 12px 6px 0;
      border-bottom: var(--m-global-border);
      text-align: start;
      vertical-align: top;
      overflow-wrap: anywhere;
    }
    th {
      font-weight: 600;
    }
    small {
      display: block;
      color: var(--m-surface-600);
      font-size: 12px;
    }
    button {
      padding: 0;
      border: 0;
      background: none;
      color: var(--m-surface-900);
      text-align: start;
    }
    button:hover {
      text-decoration: underline;
    }
    button:focus-visible,
    .scroll:focus-visible {
      outline: 2px solid var(--m-primary-color);
      outline-offset: 2px;
    }
    code {
      color: inherit;
      font-family: ui-monospace, 'Cascadia Code', Menlo, Consolas, monospace;
      font-size: 12px;
    }
  `,
})
export class TokensDocsComponent {
  protected readonly search = signal('');
  protected readonly copied = signal('');
  protected readonly example = `/* Every panel of the app */
m-panel {
  --m-panel-header-padding: 20px;
}

/* One size of the buttons, in one place */
.toolbar m-button.sm {
  --m-btn-radius: 8px;
}

/* Shared by all the components */
:root {
  --m-input-radius: 8px;
}`;

  // Every word of the search must be in the name of the component or in the variable
  protected readonly shown = computed(() => {
    const words = this.search().toLowerCase().split(/\s+/).filter(Boolean);
    return GROUPS.map(({ name, tokens }) => ({
      name,
      tokens: tokens.filter((token) => {
        const content = `${name} ${text(token)}`;
        return words.every((word) => content.includes(word));
      }),
    })).filter(({ tokens }) => tokens.length);
  });
  protected readonly count = computed(() =>
    this.shown().reduce((sum, { tokens }) => sum + tokens.length, 0),
  );

  protected states(token: Token) {
    return Object.entries(token.states ?? {});
  }

  protected async copy(name: string) {
    await navigator.clipboard?.writeText(name);
    this.copied.set(name);
  }
}
