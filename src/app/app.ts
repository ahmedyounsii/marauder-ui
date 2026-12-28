import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ConfirmDialogComponent } from './components/confirm-dialog/confirm-dialog.component';
import { HeaderThemeComponent } from './components/header-theme/header-theme.component';
import { LoaderMaskComponent } from './components/loader-mask/loader-mask.component';
import { SelectComponent } from './components/select/select.component';
import { ToastComponent } from './components/toast/toast.component';
import { ConfirmService } from './services/confirm/confirm.service';
import { LoaderService } from './services/loader/loader.service';
import { ToastService } from './services/toast/toast.service';
import { DialogComponent } from './shared/ui/dialog/dialog.component';

// Small page showing how the components are wired in a real app (ng serve).
// The full catalogue is in Storybook: npm run storybook
@Component({
  selector: 'app-root',
  imports: [
    FormsModule,
    ConfirmDialogComponent,
    DialogComponent,
    HeaderThemeComponent,
    LoaderMaskComponent,
    SelectComponent,
    ToastComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header>
      <strong>Marauder UI</strong>
      <m-header-theme />
    </header>
    <main>
      <label for="name">Nom du design</label>
      <input id="name" class="m-input m-input-fluid" placeholder="Nom du design..." [(ngModel)]="name" />
      <label for="category">Catégorie</label>
      <m-select
        inputId="category"
        placeholder="Choisir une catégorie"
        [fluid]="true"
        [options]="categories"
        [(ngModel)]="category"
      />
      <div class="actions">
        <button type="button" class="m-btn" (click)="dialogOpen.set(true)"><span>Enregistrer</span></button>
        <button type="button" class="m-btn m-btn-danger m-btn-outlined" (click)="remove()">
          <span>Supprimer</span>
        </button>
      </div>
    </main>

    <m-dialog header="Enregistrer le design" [(open)]="dialogOpen">
      <p>« {{ name() || 'Sans nom' }} » sera ajouté à vos designs.</p>
      <div dialogFooter class="dialog-actions">
        <button
          type="button"
          class="m-btn m-btn-xs m-btn-secondary m-btn-text"
          (click)="dialogOpen.set(false)"
        >
          <span>Annuler</span>
        </button>
        <button type="button" class="m-btn m-btn-xs" (click)="save()"><span>Enregistrer</span></button>
      </div>
    </m-dialog>

    <!-- Mounted once, driven by their services -->
    <m-confirm-dialog />
    <m-toast />
    @if (loader.visible()) {
      <m-loader-mask />
    }
  `,
  styles: `
    header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      height: var(--m-header-height);
      padding-inline: var(--m-layout-padding);
      border-bottom: var(--m-global-border);
    }
    main {
      display: grid;
      gap: 8px;
      max-width: 480px;
      margin: 40px auto;
      padding-inline: var(--m-layout-padding);
    }
    .actions {
      display: flex;
      gap: 8px;
      margin-top: 12px;
    }
  `,
})
export class App {
  private confirm = inject(ConfirmService);
  private toasts = inject(ToastService);
  readonly loader = inject(LoaderService);

  readonly categories = ['Anime', 'Films', 'Musique', 'Voitures'];
  readonly name = signal('');
  readonly category = signal<string | null>(null);
  readonly dialogOpen = signal(false);

  // Stands for a call to an API
  async save() {
    this.dialogOpen.set(false);
    await this.loader.during(new Promise<void>((resolve) => setTimeout(resolve, 800)));
    this.toasts.show({ type: 'success', title: 'Design enregistré', message: this.name() || 'Sans nom' });
  }

  async remove() {
    if (!(await this.confirm.confirmDelete('Ce design sera supprimé.'))) return;
    this.name.set('');
    this.category.set(null);
    this.toasts.show({ type: 'success', message: 'Design supprimé' });
  }
}
