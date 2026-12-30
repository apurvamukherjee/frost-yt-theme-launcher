import { caps, miniShortcuts, pageShortcuts, roomShortcuts, type GlobalShortcut, type Shortcut } from '../shared/shortcuts.ts';
import { isMac } from './commands.ts';
import { h, holdFocus, icon, ICONS } from './dom.ts';

/** Every shortcut on one sheet, behind the "i" button. */
export class ShortcutSheet {
  private readonly globals = h('section');
  private readonly closer = h('button', { class: 'verglas-keys-close', type: 'button', 'aria-label': 'Close', title: 'Close (Esc)' }, icon(ICONS.close));
  private readonly el: HTMLElement;
  private release: (() => void) | null = null;
  private before: Element | null = null;

  /** `ask` fetches the shortcuts Chrome holds, which can be changed; `edit` opens the page that changes them. */
  constructor(
    private readonly ask: () => Promise<GlobalShortcut[]>,
    private readonly edit: () => void,
  ) {
    const sheet = h(
      'div',
      { class: 'verglas-keys-sheet' },
      h('header', {}, h('h2', { id: 'verglas-keys-title' }, 'Keyboard shortcuts'), this.closer),
      h('div', { class: 'verglas-keys-groups' }, group('In the Listening Room', roomShortcuts(isMac)), h('div', {}, group('On the YouTube Music page', pageShortcuts(isMac)), group('In the mini player', miniShortcuts)), this.globals),
    );
    this.el = h('div', { id: 'verglas-keys', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'verglas-keys-title', tabindex: -1, hidden: true }, sheet);
    this.closer.addEventListener('click', () => this.close());
    this.el.addEventListener('pointerdown', (e) => {
      if (e.target === this.el) this.close();
    });
    this.el.addEventListener('keydown', (e) => {
      // Nothing typed here is meant for YouTube Music.
      e.stopPropagation();
      if (e.key !== 'Escape' && e.code !== 'KeyI') return;
      e.preventDefault();
      this.close();
    });
  }

  get isOpen(): boolean {
    return this.release !== null;
  }

  open(): void {
    if (this.isOpen) return;
    document.body.append(this.el);
    this.before = document.activeElement;
    this.release = holdFocus(this.el);
    this.el.hidden = false;
    // The sheet itself, so no button wears a focus ring until Tab is pressed.
    this.el.focus({ preventScroll: true });
    this.list([]);
    void this.ask().then((all) => this.list(all));
  }

  close(): void {
    this.release?.();
    this.release = null;
    this.el.hidden = true;
    if (this.before instanceof HTMLElement) this.before.focus({ preventScroll: true });
  }

  private list(all: GlobalShortcut[]): void {
    const change = h('button', { type: 'button', class: 'verglas-keys-edit' }, 'Change these…');
    change.addEventListener('click', () => {
      this.close();
      this.edit();
    });
    this.globals.replaceChildren(h('h3', {}, 'From other tabs and apps'), h('dl', {}, ...all.map((s) => row(s.does, s.keys ? [caps(s.keys)] : []))), change);
  }
}

function group(title: string, list: Shortcut[]): HTMLElement {
  return h('section', {}, h('h3', {}, title), h('dl', {}, ...list.map((s) => row(s.does, s.keys))));
}

function row(does: string, keys: string[][]): HTMLElement {
  const choices = keys.map((k) => h('span', { class: 'verglas-caps' }, ...k.map((c) => h('kbd', {}, c))));
  return h('div', {}, h('dt', {}, does), h('dd', {}, ...(choices.length ? choices : ['Not set'])));
}
