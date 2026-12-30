import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { InputComponent } from '../components/input/input.component';
import iconsCss from './marauder-icons/marauder-icons.css?raw';

@Component({
  selector: 'story-icons',
  imports: [InputComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <m-input
      icon="mi mi-search-1"
      ariaLabel="Search an icon"
      placeholder="cart, heart, trash..."
      [(value)]="query"
    />
    <p role="status">{{ found().length }} icons. Click one to copy its class.</p>
    <div class="grid">
      @for (icon of found(); track icon) {
        <button type="button" [title]="icon" (click)="copy(icon)">
          <i class="mi {{ icon }}" aria-hidden="true"></i>
          <span>{{ copied() === icon ? 'Copied' : icon }}</span>
        </button>
      }
    </div>
  `,
  styles: `
    p {
      margin: 12px 0;
      font-size: 13px;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
      gap: 8px;
    }
    button {
      display: grid;
      justify-items: center;
      gap: 8px;
      min-width: 0;
      padding: 14px 6px;
      border: var(--m-global-border);
      background: none;
      color: inherit;
    }
    button:hover {
      background: var(--m-surface-100);
    }
    i {
      font-size: 22px;
    }
    button span {
      max-width: 100%;
      overflow: hidden;
      font-size: 11px;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  `,
})
class IconsStory {
  private readonly all = [...iconsCss.matchAll(/^\.(mi-[\w-]+):+before/gm)].map((m) => m[1]);
  readonly query = signal('');
  readonly copied = signal('');
  readonly found = computed(() => {
    const query = this.query().trim().toLowerCase();
    return this.all.filter((icon) => icon.includes(query));
  });

  async copy(icon: string) {
    await navigator.clipboard?.writeText(`mi ${icon}`);
    this.copied.set(icon);
  }
}

const meta: Meta = { title: 'Icons', parameters: { controls: { disable: true } }, tags: ['!autodocs'] };
export default meta;

export const Icons: StoryObj = { render: () => ({ template: '<story-icons />', moduleMetadata: { imports: [IconsStory] } }) };
