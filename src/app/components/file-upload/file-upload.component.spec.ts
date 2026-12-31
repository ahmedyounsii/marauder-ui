import { Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { userEvent } from 'vitest/browser';
import { accessibilityProblems, find, findAll, render } from '../../../testing/render';
import { acceptsFile, FileRejection, FileUploadComponent } from './file-upload.component';

@Component({
  imports: [ReactiveFormsModule, FileUploadComponent],
  template: `
    <m-file-upload
      hint="5 kB at most"
      [multiple]="multiple()"
      [accept]="accept()"
      [maxFileSize]="maxFileSize()"
      [maxFiles]="maxFiles()"
      [preview]="preview()"
      [formControl]="control"
      (rejected)="rejected.push($event)"
    />
  `,
})
class HostComponent {
  readonly control = new FormControl<File[]>([], Validators.required);
  readonly multiple = signal(true);
  readonly accept = signal('');
  readonly maxFileSize = signal(0);
  readonly maxFiles = signal(0);
  readonly preview = signal(false);
  readonly rejected: FileRejection[][] = [];

  names() {
    return this.control.value?.map((file) => file.name);
  }
}

const file = (name: string, type = '', size = 10) => new File(['x'.repeat(size)], name, { type });
const transfer = (files: File[]) => {
  const data = new DataTransfer();
  files.forEach((item) => data.items.add(item));
  return data;
};
const native = () => find<HTMLInputElement>('input[type=file]');
const pick = (...files: File[]) => {
  native().files = transfer(files).files;
  native().dispatchEvent(new Event('change', { bubbles: true }));
};
const drag = (type: string, ...files: File[]) => {
  const event = new DragEvent(type, {
    dataTransfer: transfer(files),
    bubbles: true,
    cancelable: true,
  });
  find('.zone').dispatchEvent(event);
  return event;
};
const listed = () => findAll('.file .name').map((name) => name.innerText);
const errors = () => findAll('.errors li').map((error) => error.innerText.trim());
const choose = () => find<HTMLButtonElement>('.choose');

describe('FileUploadComponent', () => {
  it('adds the picked files to the value', async () => {
    const { componentInstance: host } = await render(HostComponent);
    expect(host.control.invalid).toBe(true);
    pick(file('a.txt'));
    pick(file('b.txt', '', 1500));
    expect(host.names()).toEqual(['a.txt', 'b.txt']);
    expect(host.control.valid).toBe(true);
    expect(host.control.touched).toBe(true);
    await expect.poll(listed).toEqual(['a.txt', 'b.txt']);
    expect(findAll('.file .size').map((size) => size.innerText)).toEqual(['10 byte', '2 kB']);
  });

  it('keeps only the last file without multiple', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.multiple.set(false);
    await expect.poll(() => choose().innerText.trim()).toBe('Choose a file');
    pick(file('a.txt'));
    pick(file('b.txt'));
    expect(host.names()).toEqual(['b.txt']);
  });

  it('takes the files dropped on it', async () => {
    const { componentInstance: host } = await render(HostComponent);
    // Otherwise the browser would open the file
    expect(drag('dragover').defaultPrevented).toBe(true);
    await expect.poll(() => find('.zone').classList.contains('dragging')).toBe(true);
    expect(drag('drop', file('a.txt'), file('b.txt')).defaultPrevented).toBe(true);
    expect(host.names()).toEqual(['a.txt', 'b.txt']);
    await expect.poll(() => find('.zone').classList.contains('dragging')).toBe(false);
  });

  it('turns away the wrong types, the large files and the ones in excess', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.accept.set('.txt,image/*');
    host.maxFileSize.set(5000);
    host.maxFiles.set(2);
    await expect.poll(() => native().accept).toBe('.txt,image/*');
    const files = [
      file('a.txt'),
      file('b.pdf', 'application/pdf'),
      file('c.png', 'image/png', 6000),
      file('d.png', 'image/png'),
      file('e.txt'),
    ];
    pick(...files);
    expect(host.names()).toEqual(['a.txt', 'd.png']);
    const reasons = host.rejected[0].map(({ file, reason }) => [file.name, reason]);
    expect(reasons).toEqual([
      ['b.pdf', 'type'],
      ['c.png', 'size'],
      ['e.txt', 'count'],
    ]);
    await expect
      .poll(errors)
      .toEqual([
        'b.pdf: this type of file is not accepted',
        'c.png is larger than 5 kB',
        'At most 2 files',
      ]);
  });

  it('removes a file, and moves the focus to the next one', async () => {
    const { componentInstance: host } = await render(HostComponent);
    pick(file('a.txt'), file('b.txt'));
    await expect.poll(listed).toEqual(['a.txt', 'b.txt']);
    findAll('.remove')[0].focus();
    await userEvent.keyboard('{Enter}');
    expect(host.names()).toEqual(['b.txt']);
    const label = () => document.activeElement?.getAttribute('aria-label');
    await expect.poll(label).toBe('Remove b.txt');
    await userEvent.keyboard('{Enter}');
    expect(host.names()).toEqual([]);
    await expect.poll(() => document.activeElement).toBe(choose());
  });

  it('opens the files of the computer with the keyboard', async () => {
    await render(HostComponent);
    let opened = 0;
    native().addEventListener('click', (event) => {
      event.preventDefault();
      opened++;
    });
    choose().focus();
    await userEvent.keyboard('{Enter}');
    expect(opened).toBe(1);
  });

  it('shows the pictures with preview', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.preview.set(true);
    pick(file('a.png', 'image/png'), file('b.txt', 'text/plain'));
    await expect.poll(() => findAll('.file').length).toBe(2);
    const pictures = findAll<HTMLImageElement>('.file img');
    expect(pictures.map(({ src }) => src.startsWith('blob:'))).toEqual([true]);
  });

  it('follows the value given', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.control.setValue([file('a.txt')]);
    await expect.poll(listed).toEqual(['a.txt']);
    host.control.reset();
    await expect.poll(listed).toEqual([]);
  });

  it('does not change when disabled', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.control.setValue([file('a.txt')]);
    host.control.disable();
    await expect.poll(() => choose().disabled).toBe(true);
    await expect.poll(() => find<HTMLButtonElement>('.remove').disabled).toBe(true);
    drag('drop', file('b.txt'));
    expect(host.names()).toEqual(['a.txt']);
  });

  it('knows the types accepted', () => {
    const photo = file('Photo.JPG', 'image/jpeg');
    expect(acceptsFile(photo, '')).toBe(true);
    expect(acceptsFile(photo, '.png, .jpg')).toBe(true);
    expect(acceptsFile(photo, 'image/*')).toBe(true);
    expect(acceptsFile(photo, 'image/jpeg')).toBe(true);
    expect(acceptsFile(photo, '.png,application/pdf')).toBe(false);
  });

  it('has no accessibility problem', async () => {
    await render(HostComponent);
    pick(file('a.txt'));
    await expect.poll(listed).toEqual(['a.txt']);
    expect(document.getElementById(choose().getAttribute('aria-describedby')!)?.innerText).toBe(
      '5 kB at most',
    );
    expect(await accessibilityProblems()).toEqual([]);
  });
});
