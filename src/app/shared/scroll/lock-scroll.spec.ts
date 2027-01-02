import { lockScroll } from './lock-scroll';

describe('lockScroll', () => {
  const html = document.documentElement;
  let page: HTMLElement;
  let header: HTMLElement;

  beforeEach(() => {
    page = document.createElement('div');
    page.innerHTML = '<div style="position: sticky; top: 0; height: 50px"></div>';
    page.style.height = '5000px';
    header = page.firstElementChild as HTMLElement;
    document.body.prepend(page);
  });

  afterEach(() => {
    page.remove();
    html.removeAttribute('style');
    document.body.removeAttribute('style');
    window.scrollTo(0, 0);
  });

  // With the overflow of reset.css on html, and without
  for (const overflow of ['scroll', 'visible']) {
    it(`keeps the sticky elements and the scroll, html in overflow-y: ${overflow}`, () => {
      html.style.overflowY = overflow;
      window.scrollTo(0, 600);
      expect(header.getBoundingClientRect().top).toBe(0);
      const { width } = header.getBoundingClientRect();

      const unlock = lockScroll(document);
      expect(window.scrollY).toBe(600);
      expect(header.getBoundingClientRect().top).toBe(0);
      expect(header.getBoundingClientRect().width).toBe(width);
      const scroller = overflow === 'scroll' ? html : document.body;
      expect(getComputedStyle(scroller).overflowY).toBe('hidden');

      unlock();
      expect(window.scrollY).toBe(600);
      expect(getComputedStyle(html).overflowY).toBe(overflow);
      expect(document.body.style.overflow).toBe('');
      expect(html.style.scrollbarGutter).toBe('');
    });
  }

  it('stays blocked until the last overlay closes', () => {
    html.style.overflowY = 'scroll';
    const first = lockScroll(document);
    const second = lockScroll(document);
    first();
    expect(getComputedStyle(html).overflowY).toBe('hidden');
    second();
    expect(getComputedStyle(html).overflowY).not.toBe('hidden');
  });
});
