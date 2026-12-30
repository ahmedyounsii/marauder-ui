import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  linkedSignal,
  numberAttribute,
} from '@angular/core';

export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type AvatarShape = 'circle' | 'square';

// Background of the initials, picked from the name so a person keeps the same color
const TONES = ['blue', 'green', 'amber', 'red', 'indigo', 'violet', 'pink', 'teal', 'orange', 'cyan'];

// "Amira Ben Salah" gives "AB", "Karim" gives "KA"
export function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return '';
  const letters = words.length > 1 ? words[0][0] + words[1][0] : words[0].slice(0, 2);
  return letters.toLocaleUpperCase();
}

// Picture of a person or a thing: [image], else the initials of [name], else [icon].
// A broken image falls back to the initials. With a name, screen readers read it; without one
// the avatar is decorative.
@Component({
  selector: 'm-avatar',
  template: `
    @if (image() && !broken()) {
      <img [src]="image()" alt="" (error)="broken.set(true)" />
    } @else if (initials()) {
      <span class="initials" aria-hidden="true">{{ initials() }}</span>
    } @else {
      <i [class]="icon()" aria-hidden="true"></i>
    }
    <ng-content />
  `,
  styleUrl: '../../shared/base.scss',
  styles: `
    /* Defaults of the variables. :where() keeps them weak: any rule on m-avatar overrides them */
    :where(:host) {
      --m-avatar-size: 40px;
      --m-avatar-font-size: 15px;
      --m-avatar-font-weight: 600;
      --m-avatar-radius: 50%;
      --m-avatar-background: var(--m-surface-200);
      --m-avatar-color: var(--m-surface-700);
      /* Ring between the avatars of a group */
      --m-avatar-ring: 2px solid var(--m-surface-0);
    }

    :where(:host(.xs)) {
      --m-avatar-size: 24px;
      --m-avatar-font-size: 10px;
    }
    :where(:host(.sm)) {
      --m-avatar-size: 32px;
      --m-avatar-font-size: 12px;
    }
    :where(:host(.lg)) {
      --m-avatar-size: 56px;
      --m-avatar-font-size: 20px;
    }
    :where(:host(.xl)) {
      --m-avatar-size: 80px;
      --m-avatar-font-size: 28px;
    }
    :where(:host(.square)) {
      --m-avatar-radius: var(--m-card-radius);
    }
    :where(:host(.toned)) {
      --m-avatar-background: color-mix(in srgb, var(--m-avatar-tone) 16%, var(--m-surface-0));
      --m-avatar-color: color-mix(in srgb, var(--m-avatar-tone) 80%, var(--m-surface-900));
    }

    :host {
      position: relative;
      display: inline-flex;
      flex-shrink: 0;
      align-items: center;
      justify-content: center;
      box-sizing: border-box;
      width: var(--m-avatar-size);
      height: var(--m-avatar-size);
      border-radius: var(--m-avatar-radius);
      background: var(--m-avatar-background);
      color: var(--m-avatar-color);
      font-size: var(--m-avatar-font-size);
      font-weight: var(--m-avatar-font-weight);
      line-height: 1;
      vertical-align: middle;
      user-select: none;
    }

    img {
      width: 100%;
      height: 100%;
      border-radius: inherit;
      object-fit: cover;
    }

    i {
      font-size: calc(var(--m-avatar-size) * 0.45);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'hostClass()',
    '[style.--m-avatar-tone]': 'tone()',
    '[attr.role]': "label() ? 'img' : null",
    '[attr.aria-label]': 'label() || null',
    '[attr.aria-hidden]': 'label() ? null : true',
  },
})
export class AvatarComponent {
  readonly image = input('');
  // Full name: gives the initials, the color and what screen readers read
  readonly name = input('');
  // Shown without an image and a name
  readonly icon = input('mi mi-user-1');
  readonly size = input<AvatarSize>('md');
  readonly shape = input<AvatarShape>('circle');
  // Read instead of the name, e.g. "Amira, online"
  readonly ariaLabel = input('');

  // The image failed to load: back to the initials, until another image is given
  protected readonly broken = linkedSignal({ source: this.image, computation: () => false });
  protected readonly initials = computed(() => initialsOf(this.name()));
  protected readonly label = computed(() => this.ariaLabel() || this.name());
  protected readonly tone = computed(() => {
    const name = this.name();
    if (!name || (this.image() && !this.broken())) return null;
    let hash = 0;
    for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) | 0;
    return `var(--m-${TONES[Math.abs(hash) % TONES.length]}-500)`;
  });
  protected readonly hostClass = computed(() =>
    [this.size(), this.shape(), this.tone() ? 'toned' : ''].filter(Boolean).join(' '),
  );
}

// Avatars that overlap, e.g. the people on a project. [extra] adds a "+3" avatar at the end.
// Give the group the size of its avatars: <m-avatar-group size="sm"><m-avatar size="sm" />...
@Component({
  selector: 'm-avatar-group',
  template: `
    <ng-content />
    @if (extra() > 0) {
      <span class="extra" [attr.aria-label]="extraLabel() || null" [attr.role]="extraLabel() ? 'img' : null">
        +{{ extra() }}
      </span>
    }
  `,
  styleUrl: '../../shared/base.scss',
  styles: `
    :where(:host) {
      --m-avatar-group-overlap: -10px;
      --m-avatar-group-extra-size: 40px;
      --m-avatar-group-extra-font-size: 13px;
    }
    :where(:host(.xs)) {
      --m-avatar-group-overlap: -6px;
      --m-avatar-group-extra-size: 24px;
      --m-avatar-group-extra-font-size: 10px;
    }
    :where(:host(.sm)) {
      --m-avatar-group-overlap: -8px;
      --m-avatar-group-extra-size: 32px;
      --m-avatar-group-extra-font-size: 11px;
    }
    :where(:host(.lg)) {
      --m-avatar-group-extra-size: 56px;
      --m-avatar-group-extra-font-size: 16px;
    }
    :where(:host(.xl)) {
      --m-avatar-group-overlap: -14px;
      --m-avatar-group-extra-size: 80px;
      --m-avatar-group-extra-font-size: 20px;
    }

    :host {
      display: inline-flex;
      align-items: center;
    }

    :host ::ng-deep > m-avatar,
    .extra {
      border: var(--m-avatar-ring, 2px solid var(--m-surface-0));
    }

    :host ::ng-deep > m-avatar + m-avatar,
    :host ::ng-deep > m-avatar + .extra {
      margin-inline-start: var(--m-avatar-group-overlap);
    }

    .extra {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      box-sizing: border-box;
      width: var(--m-avatar-group-extra-size);
      height: var(--m-avatar-group-extra-size);
      margin-inline-start: var(--m-avatar-group-overlap);
      border-radius: 50%;
      background: var(--m-surface-100);
      color: var(--m-surface-600);
      font-size: var(--m-avatar-group-extra-font-size);
      font-weight: 600;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: 'group', '[class]': 'size()' },
})
export class AvatarGroupComponent {
  // Size of the avatars inside, for the overlap and the "+3" avatar
  readonly size = input<AvatarSize>('md');
  // People not shown
  readonly extra = input(0, { transform: numberAttribute });
  // Read for the "+3" avatar: "3 more people"
  readonly extraLabel = input('');
}
