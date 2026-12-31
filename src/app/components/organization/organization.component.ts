import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  model,
  output,
  TemplateRef,
  untracked,
} from '@angular/core';
import { UiTranslatePipe } from '../../shared/i18n/translate.pipe';
import { AvatarComponent } from '../avatar/avatar.component';
import { IconComponent, type IconSeverity } from '../icon/icon.component';

export type OrganizationKey = string | number;

export interface OrganizationNode<T = unknown> {
  // Unique in the chart
  key: OrganizationKey;
  // Person or team: text or translation key
  name: string;
  // Under the name, e.g. the job: text or translation key
  title?: string;
  // Picture of the avatar. Without one, it shows the initials
  image?: string;
  // Icon classes, e.g. "mi mi-users": an m-icon instead of the avatar
  icon?: string;
  // Color of the icon: a severity ("primary" by default), or any CSS color, that wins over it
  severity?: IconSeverity;
  color?: string;
  children?: readonly OrganizationNode<T>[];
  // false, without children: they are not loaded yet, and (loadChildren) asks for them
  leaf?: boolean;
  // Anything the app needs back in the outputs and the template
  data?: T;
}

// Organization chart: cards with an avatar or an icon, linked from top to bottom, with a button to hide or show the ones
// under each. All of them are shown, but the ones under [(collapsedKeys)].
// Children loaded on demand: give the node leaf: false and no children, then put them in [nodes] on
// (loadChildren). The button spins meanwhile; if it fails, take the key out of [(loadingKeys)].
// <m-organization [nodes]="nodes" (loadChildren)="load($event)" />
// With [selectable], [(selection)] holds the keys of the selected nodes.
// Custom content of the cards: <ng-template #node let-node>.
@Component({
  selector: 'm-organization',
  imports: [NgTemplateOutlet, UiTranslatePipe, AvatarComponent, IconComponent],
  templateUrl: './organization.component.html',
  styleUrls: ['../../shared/base.scss', './organization.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrganizationComponent<T = unknown> {
  // Top of the chart: usually only one
  readonly nodes = input<readonly OrganizationNode<T>[]>([]);
  // Nodes whose children are hidden
  readonly collapsedKeys = model<readonly OrganizationKey[]>([]);
  // Nodes waiting for their children: added by a click, removed once they are in [nodes]
  readonly loadingKeys = model<readonly OrganizationKey[]>([]);
  // A click on a card selects it with everybody under it, and another one unselects them
  readonly selectable = input(false, { transform: booleanAttribute });
  // Selected nodes, with all the ones under them, also collapsed or loaded later
  readonly selection = model<readonly OrganizationKey[]>([]);
  // "Organization chart" in the current language by default
  readonly ariaLabel = input('');
  readonly expand = output<OrganizationNode<T>>();
  readonly collapse = output<OrganizationNode<T>>();
  // The button of a node with leaf: false was clicked: load its children
  readonly loadChildren = output<OrganizationNode<T>>();

  protected readonly nodeTpl =
    contentChild<TemplateRef<{ $implicit: OrganizationNode<T> }>>('node');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);

  private readonly collapsed = computed(() => new Set(this.collapsedKeys()));
  private readonly selected = computed(() => new Set(this.selection()));
  private readonly loading = computed(() => new Set(this.loadingKeys()));
  // Last button clicked: it stays under the mouse when the chart gets wider or narrower
  private anchor: HTMLElement | null = null;

  constructor() {
    // A wide chart starts on its middle, where the top is
    afterNextRender(() => {
      const middle = (this.host.scrollWidth - this.host.clientWidth) / 2;
      const rtl = getComputedStyle(this.host).direction === 'rtl';
      this.host.scrollLeft = rtl ? -middle : middle;
    });

    // Runs before the cards are drawn again: the anchor is still at its old place
    effect(() => {
      this.nodes();
      this.collapsed();
      const anchor = this.anchor;
      if (!anchor?.isConnected) return;
      const before = anchor.getBoundingClientRect().left;
      afterNextRender(
        () => {
          if (!anchor.isConnected) return;
          this.host.scrollLeft += anchor.getBoundingClientRect().left - before;
        },
        { injector: this.injector },
      );
    });

    // A selected node always has its whole team selected
    effect(() => {
      if (!this.selectable()) return;
      const keys = new Set(this.selection());
      const size = keys.size;
      const walk = (nodes: readonly OrganizationNode<T>[], inside: boolean) => {
        for (const node of nodes) {
          if (inside) keys.add(node.key);
          walk(node.children ?? [], keys.has(node.key));
        }
      };
      walk(this.nodes(), false);
      if (keys.size > size) this.selection.set([...keys]);
    });

    effect(() => {
      const nodes = this.nodes();
      untracked(() => {
        const keys = this.loadingKeys();
        if (!keys.length) return;
        const waiting = new Set<OrganizationKey>();
        const walk = (list: readonly OrganizationNode<T>[]) => {
          for (const node of list) {
            if (this.isLazy(node)) waiting.add(node.key);
            walk(node.children ?? []);
          }
        };
        walk(nodes);
        const left = keys.filter((key) => waiting.has(key));
        if (left.length < keys.length) this.loadingKeys.set(left);
      });
    });
  }

  protected hasChildren(node: OrganizationNode<T>) {
    return !!node.children?.length || this.isLazy(node);
  }

  protected isExpanded(node: OrganizationNode<T>) {
    return !!node.children?.length && !this.collapsed().has(node.key);
  }

  protected isLoading(node: OrganizationNode<T>) {
    return this.isLazy(node) && this.loading().has(node.key);
  }

  protected isSelected(node: OrganizationNode<T>) {
    return this.selectable() && this.selected().has(node.key);
  }

  protected select(node: OrganizationNode<T>) {
    const keys = new Set(this.selection());
    const add = !keys.has(node.key);
    const mark = (other: OrganizationNode<T>) => {
      if (add) keys.add(other.key);
      else keys.delete(other.key);
      other.children?.forEach(mark);
    };
    mark(node);
    if (!add) {
      // The ones above don't have their whole team anymore
      const clear = (nodes: readonly OrganizationNode<T>[]): boolean =>
        nodes.some((other) => {
          const above = other.key === node.key || clear(other.children ?? []);
          if (above) keys.delete(other.key);
          return above;
        });
      clear(this.nodes());
    }
    this.selection.set([...keys]);
  }

  protected toggle(node: OrganizationNode<T>, event: Event) {
    if (this.isLoading(node)) return;
    this.anchor = event.currentTarget as HTMLElement;
    if (this.isExpanded(node)) {
      this.collapsedKeys.update((keys) => [...keys, node.key]);
      this.collapse.emit(node);
      return;
    }
    if (this.collapsed().has(node.key)) {
      this.collapsedKeys.update((keys) => keys.filter((key) => key !== node.key));
    }
    if (this.isLazy(node)) {
      this.loadingKeys.update((keys) => [...keys, node.key]);
      this.loadChildren.emit(node);
    } else {
      this.expand.emit(node);
    }
  }

  // An empty list is loaded: there is nobody under this one
  private isLazy(node: OrganizationNode<T>) {
    return node.leaf === false && !node.children;
  }
}
