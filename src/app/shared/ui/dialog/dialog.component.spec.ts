import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DialogComponent } from './dialog.component';

@Component({
  imports: [DialogComponent],
  template: `
    <m-dialog [(open)]="open" header="Terms">
      <div [style.height.px]="height()">Text</div>
      @if (button()) {
        <button type="button">Accept</button>
      }
    </m-dialog>
  `,
})
class HostComponent {
  readonly open = signal(true);
  readonly height = signal(5000);
  readonly button = signal(false);
}

describe('m-dialog', () => {
  async function body(set: (host: HostComponent) => void = () => {}) {
    const fixture = TestBed.createComponent(HostComponent);
    set(fixture.componentInstance);
    await fixture.whenStable();
    // The size of the body is known after the next frame
    await new Promise((resolve) => setTimeout(resolve, 50));
    await fixture.whenStable();
    return (fixture.nativeElement as HTMLElement).querySelector('.dialog-body')!;
  }

  it('can scroll a long text with the keyboard', async () => {
    const element = await body();
    expect(element.getAttribute('tabindex')).toBe('0');
    expect(element.getAttribute('role')).toBe('region');
    const title = element.getAttribute('aria-labelledby')!;
    expect(document.getElementById(title)?.textContent).toBe('Terms');
  });

  it('is not a tab stop when it fits, or has a control', async () => {
    const short = await body((host) => host.height.set(50));
    expect(short.hasAttribute('tabindex')).toBe(false);
    const withButton = await body((host) => host.button.set(true));
    expect(withButton.hasAttribute('tabindex')).toBe(false);
  });
});
