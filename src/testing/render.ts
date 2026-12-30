import { Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import axe from 'axe-core';
import { provideUi } from '../app/services/language.service';

// Shows a test component in the page, in English. TestBed removes it after the test
export async function render<T>(component: Type<T>): Promise<ComponentFixture<T>> {
  TestBed.configureTestingModule({ providers: [provideUi({ lang: 'en' })] });
  const fixture = TestBed.createComponent(component);
  await fixture.whenStable();
  return fixture;
}

export const find = <T extends HTMLElement = HTMLElement>(selector: string): T => {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Nothing matches ${selector}`);
  return element;
};

export const findAll = <T extends HTMLElement = HTMLElement>(selector: string): T[] => [
  ...document.querySelectorAll<T>(selector),
];

export const byText = (selector: string, text: string): HTMLElement => {
  const element = findAll(selector).find((other) => other.innerText.trim().includes(text));
  if (!element) throw new Error(`No ${selector} with the text "${text}"`);
  return element;
};

export const focused = (): string =>
  (document.activeElement as HTMLElement | null)?.innerText.trim().split('\n')[0] ?? '';

// Rules broken by what is on the screen, e.g. an open list: npm run test:a11y only sees them closed.
// Not the contrasts, which change while a panel fades in
export async function accessibilityProblems(): Promise<string[]> {
  const { violations } = await axe.run(document.body, {
    runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],
    // Pages of the test runner have no title nor language
    rules: {
      'document-title': { enabled: false },
      'html-has-lang': { enabled: false },
      'color-contrast': { enabled: false },
    },
  });
  return violations.map(({ id, nodes }) => `${id}: ${nodes[0].html}`);
}
