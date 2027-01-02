import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ThemePanelComponent } from '../components/theme-panel/theme-panel.component';
import { contrast, createShades } from '../themes/brand-color';
import { find, findAll } from '../../testing/render';
import { provideUi } from './language.service';
import { ThemeService } from './theme.service';
import type { UiTheme } from './ui-config';

const root = document.documentElement;
const KEYS = ['dark-mode', 'primary-color', 'surface-color'];

// The app starts: provideUi, then the first effects
function start(theme?: UiTheme, providers: unknown[] = []) {
  TestBed.configureTestingModule({ providers: [provideUi({ theme }), ...(providers as [])] });
  const service = TestBed.inject(ThemeService);
  TestBed.tick();
  return service;
}

function set(service: ThemeService, color: Parameters<ThemeService['setPrimary']>[0]) {
  service.setPrimary(color);
  TestBed.tick();
}

const rgb = (hex: string) =>
  `rgb(${[1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16)).join(', ')})`;

// Value of a token on the page, as the browser computes it
function color(token: string) {
  const element = document.body.appendChild(document.createElement('i'));
  element.style.color = `var(--m-${token})`;
  const value = getComputedStyle(element).color;
  element.remove();
  return value;
}

function reset() {
  KEYS.forEach((key) => localStorage.removeItem(key));
  root.removeAttribute('data-primary');
  root.removeAttribute('data-surface');
  root.classList.remove('m-dark');
  document.getElementById('m-primary-custom')?.remove();
}

describe('ThemeService', () => {
  beforeEach(reset);
  afterEach(() => {
    vi.restoreAllMocks();
    reset();
  });

  it('changes nothing in an app without a theme', () => {
    localStorage.setItem('primary-color', 'blue');
    TestBed.configureTestingModule({ providers: [provideUi()] });
    TestBed.tick();
    expect(root.hasAttribute('data-primary')).toBe(false);

    TestBed.inject(ThemeService);
    TestBed.tick();
    expect(root.getAttribute('data-primary')).toBe('blue');
    expect(document.getElementById('m-primary-custom')).toBeNull();
  });

  it('gives the brand color to the tokens, without storing it', () => {
    start({ primary: '#7C3AED', mode: 'light' });
    const shades = createShades('#7c3aed');
    expect(root.getAttribute('data-primary')).toBe('custom');
    expect(color('primary-500')).toBe(rgb('#7c3aed'));
    expect(color('primary-100')).toBe(rgb(shades[100]));
    expect(color('primary-color')).toBe(rgb('#7c3aed'));
    expect(color('primary-hover-color')).toBe(rgb(shades[600]));
    expect(color('primary-contrast-color')).toBe('rgb(255, 255, 255)');
    expect(localStorage.getItem('primary-color')).toBeNull();
  });

  it('reverses the shades in dark mode, and still darkens the hover under a white text', () => {
    start({ primary: '#7c3aed', mode: 'dark' });
    const shades = createShades('#7c3aed');
    expect(root.classList.contains('m-dark')).toBe(true);
    expect(color('primary-500')).toBe(rgb('#7c3aed'));
    expect(color('primary-100')).toBe(rgb(shades[900]));
    expect(color('primary-950')).toBe(rgb(shades[50]));
    expect(color('primary-hover-color')).toBe(rgb(shades[600]));
    expect(color('primary-active-color')).toBe(rgb(shades[700]));
  });

  it('keeps the text readable on every state of a light color, in both modes', () => {
    const service = start({ primary: '#22c55e' });
    const shades = createShades('#22c55e');
    for (const mode of ['light', 'dark'] as const) {
      service.setMode(mode);
      TestBed.tick();
      expect(color('primary-contrast-color')).toBe('rgb(0, 0, 0)');
      expect(color('primary-hover-color')).toBe(rgb(shades[400]));
      expect(color('primary-active-color')).toBe(rgb(shades[300]));
    }
    expect(contrast('#000000', shades[400])).toBeGreaterThan(4.5);
  });

  it('takes the shades of the app and a built-in palette', () => {
    const shades = { ...createShades('#7c3aed'), 100: '#ABCDEF' };
    const service = start({ primary: shades, mode: 'light' });
    expect(color('primary-100')).toBe(rgb('#abcdef'));
    set(service, 'rose');
    expect(root.getAttribute('data-primary')).toBe('rose');
    expect(color('primary-500')).toBe(rgb('#f43f5e'));
  });

  it('changes at runtime, and remembers the choice', () => {
    const service = start({ primary: '#7c3aed' });
    set(service, '#0AF');
    expect(color('primary-500')).toBe(rgb('#00aaff'));
    expect(localStorage.getItem('primary-color')).toBe('#00aaff');
    // Not the default of this app
    set(service, 'emerald');
    expect(root.hasAttribute('data-primary')).toBe(false);
    expect(localStorage.getItem('primary-color')).toBe('emerald');
    set(service, service.defaultPrimary);
    expect(color('primary-500')).toBe(rgb('#7c3aed'));
    expect(localStorage.getItem('primary-color')).toBeNull();
    expect(findAll('#m-primary-custom').length).toBe(1);
  });

  it('prefers what the user picked to provideUi', () => {
    localStorage.setItem('primary-color', 'orange');
    localStorage.setItem('dark-mode', 'system');
    const service = start({ primary: '#7c3aed', surface: 'slate', mode: 'dark' });
    expect(service.primary()).toBe('orange');
    expect(service.surface()).toBe('slate');
    expect(service.mode()).toBe('system');
  });

  it('warns about a wrong color and uses the default one', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const service = start({ primary: 'not-a-color' });
    expect(service.primary()).toBe('emerald');
    expect(root.hasAttribute('data-primary')).toBe(false);
    expect(warn).toHaveBeenCalledOnce();
    expect(warn.mock.calls[0][0]).toContain('"not-a-color"');
    set(service, '#12');
    expect(service.primary()).toBe('emerald');
    expect(warn).toHaveBeenCalledTimes(2);
  });

  it('does not read the storage on the server', () => {
    localStorage.setItem('primary-color', 'orange');
    const service = start({ primary: '#7c3aed' }, [{ provide: PLATFORM_ID, useValue: 'server' }]);
    expect(service.primary()).toBe('#7c3aed');
    expect(find('#m-primary-custom').textContent).toContain('#7c3aed');
    expect(localStorage.getItem('primary-color')).toBe('orange');
  });

  it('shows the custom colors first in the theme panel', async () => {
    const service = start({ primary: '#7c3aed' });
    const fixture = TestBed.createComponent(ThemePanelComponent);
    await fixture.whenStable();
    const row = () =>
      findAll('.section:nth-child(2) .swatch').map((swatch) => [
        swatch.getAttribute('aria-label'),
        swatch.getAttribute('aria-pressed'),
        swatch.tabIndex,
      ]);
    expect(row().length).toBe(7);
    expect(row()[0]).toEqual(['#7c3aed', 'true', 0]);
    expect(row()[1]).toEqual(['Emerald', 'false', -1]);

    service.setPrimary('#ff0000');
    await fixture.whenStable();
    expect(row().slice(0, 2)).toEqual([
      ['#7c3aed', 'false', -1],
      ['#ff0000', 'true', 0],
    ]);

    findAll('.section:nth-child(2) .swatch')[0].click();
    await fixture.whenStable();
    expect(service.primary()).toBe('#7c3aed');
    expect(row().length).toBe(7);
  });
});
