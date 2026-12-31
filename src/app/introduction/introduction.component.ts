import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { SELECT_STORY } from 'storybook/internal/core-events';
import { addons } from 'storybook/preview-api';
import { ButtonComponent } from '../components/button/button.component';
import { DatepickerComponent, type DatepickerValue } from '../components/datepicker/datepicker.component';
import { RatingStarsComponent } from '../components/rating-stars/rating-stars.component';
import { SelectButtonComponent, toSelectOptions } from '../components/selectbutton/selectbutton.component';
import { SliderComponent } from '../components/slider/slider.component';
import { TagComponent } from '../components/tag/tag.component';
import { ThemePanelComponent } from '../components/theme-panel/theme-panel.component';
import { ToggleSwitchComponent } from '../components/toggleswitch/toggleswitch.component';
import { ThemeService } from '../services/theme.service';
import { CodeComponent } from './code.component';

const PRICE = 35;
const GIFT_PRICE = 5;

// Names of the stories, by section of the sidebar
const COMPONENTS: Record<string, string> = {
  Actions: 'Button',
  Forms:
    'Input Textarea InputNumber InputMask InputOtp Password SearchInput Autocomplete Select CountrySelect CurrencySelect PhoneInput Datepicker TimePicker ColorPicker FileUpload Checkbox Radio ToggleSwitch SelectButton Slider Knob RatingStars DynamicForm',
  Overlays: 'Dialog ConfirmDialog Drawer BottomDrawer Popover Tooltip Toast LoaderMask',
  Feedback: 'Message Empty Skeleton ProgressBar',
  Navigation: 'Breadcrumb Stepper Sidebar HeaderNav',
  Display:
    'Table EditableTable Paginator NavTabs Accordion Panel Card Carousel Tree Organization Timeline PickList Splitter Divider MeterGroup Tag Badge Avatar Icon Country Currency',
};

const GROUPS = Object.entries(COMPONENTS).map(([name, items]) => ({
  name,
  items: items.split(' ').map((item) => ({ name: item, id: `${name}-${item}--docs`.toLowerCase() })),
}));

// First page of the Storybook. Not part of the npm package
@Component({
  selector: 'story-introduction',
  imports: [
    ButtonComponent,
    CodeComponent,
    DatepickerComponent,
    RatingStarsComponent,
    SelectButtonComponent,
    SliderComponent,
    TagComponent,
    ThemePanelComponent,
    ToggleSwitchComponent,
  ],
  templateUrl: './introduction.component.html',
  styleUrl: './introduction.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IntroductionComponent {
  private readonly theme = inject(ThemeService);

  protected readonly groups = GROUPS;
  protected readonly count = GROUPS.reduce((sum, group) => sum + group.items.length, 0);

  // Order
  protected readonly sizes = toSelectOptions(['S', 'M', 'L', 'XL'], (size) => size);
  protected readonly size = signal('M');
  protected readonly quantity = signal(3);
  protected readonly date = signal<DatepickerValue>(null);
  protected readonly gift = signal(true);
  protected readonly saved = signal(false);
  protected readonly total = computed(() => this.quantity() * PRICE + (this.gift() ? GIFT_PRICE : 0));

  protected readonly rating = signal(0);
  protected readonly radius = signal(8);
  protected readonly padding = signal(20);

  protected readonly themeCode = computed(
    () => `import { ThemeService } from 'marauder-ui';

const theme = inject(ThemeService);

theme.setMode('${this.theme.mode()}');
theme.setPrimary('${this.theme.primary()}');
theme.setSurface('${this.theme.surface()}');`,
  );

  protected readonly cssCode = computed(
    () => `// Every button of the app
m-button {
  --m-btn-radius: ${this.radius()}px;
  --m-btn-padding: 8px ${this.padding()}px;
}`,
  );

  protected readonly angularJson = `"assets": [
  { "glob": "**/*", "input": "public" },
  {
    "glob": "**/*",
    "input": "node_modules/marauder-ui/assets",
    "output": "/"
  }
],
"styles": [
  "node_modules/marauder-ui/styles.css",
  "src/styles.scss"
]`;

  protected readonly appConfig = `import { ApplicationConfig } from '@angular/core';
import { provideUi } from 'marauder-ui';

export const appConfig: ApplicationConfig = {
  providers: [provideUi({ lang: 'en' })], // or 'fr'
};`;

  protected readonly useCode = `import { Component, signal } from '@angular/core';
import { ButtonComponent, RatingStarsComponent } from 'marauder-ui';

@Component({
  selector: 'app-review',
  imports: [ButtonComponent, RatingStarsComponent],
  template: \`
    <m-rating-stars editable size="lg"
      label="Your rating" [(value)]="rating" />
    <m-button icon="mi mi-star" [disabled]="!rating()">
      Send review
    </m-button>
  \`,
})
export class ReviewComponent {
  readonly rating = signal(0);
}`;

  protected scrollTo(section: HTMLElement) {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    section.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
    section.focus({ preventScroll: true });
  }

  protected href(id: string) {
    return `./?path=/${id.endsWith('--docs') ? 'docs' : 'story'}/${id}`;
  }

  // Changes the page without reloading Storybook. Ctrl+click and co. still open a new tab
  protected open(event: MouseEvent, storyId: string) {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    addons.getChannel().emit(SELECT_STORY, { storyId });
  }
}
