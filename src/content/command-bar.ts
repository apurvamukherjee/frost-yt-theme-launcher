import { artAtSize } from '../shared/art.ts';
import { rank, type Findable } from '../shared/match.ts';
import { h, holdFocus, icon } from './dom.ts';

export interface Command extends Findable {
  /** Groups commands under a heading while nothing is typed. */
  section: string;
  /** The smaller words after the title: an artist, or what's set now. */
  detail?: string;
  icon?: string;
  art?: string | null;
  keys?: string;
  /** Offered before anything is typed. */
  upfront?: boolean;
  run: () => void;
}

const MAX = 8;

/**
 * Type a few letters to do anything Verglas or the player can do. `list` is asked for the
 * commands each time the bar opens, so songs and states are current; `fallback` is offered last,
 * for words that match nothing.
 */
export class CommandBar {
  private readonly input = h('input', {
    type: 'text',
    class: 'verglas-cmd-input',
    placeholder: 'Search the queue, or do something…',
    autocomplete: 'off',
    spellcheck: 'false',
    role: 'combobox',
    'aria-expanded': 'true',
    'aria-controls': 'verglas-cmd-list',
    'aria-autocomplete': 'list',
    'aria-label': 'Search the queue and commands',
  });
  private readonly results = h('div', { id: 'verglas-cmd-list', class: 'verglas-cmd-list', role: 'listbox', 'aria-label': 'Results' });
  private readonly el = h('div', { id: 'verglas-cmd', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Verglas command bar', hidden: true }, h('div', { class: 'verglas-cmd-sheet' }, this.input, this.results));
  private commands: Command[] = [];
  private found: Command[] = [];
  private at = 0;
  private release: (() => void) | null = null;
  private before: Element | null = null;

  constructor(
    private readonly list: () => Command[],
    private readonly fallback: (query: string) => Command,
  ) {
    this.input.addEventListener('input', () => this.search());
    this.el.addEventListener('pointerdown', (e) => {
      if (e.target === this.el) this.close();
    });
    this.el.addEventListener('keydown', (e) => this.onKey(e));
  }

  get isOpen(): boolean {
    return this.release !== null;
  }

  toggle(): void {
    if (this.isOpen) this.close();
    else this.open();
  }

  open(): void {
    if (this.isOpen) return;
    document.body.append(this.el);
    this.before = document.activeElement;
    this.release = holdFocus(this.el);
    this.commands = this.list();
    this.input.value = '';
    this.el.hidden = false;
    this.search();
    this.input.focus();
  }

  close(): void {
    this.release?.();
    this.release = null;
    this.el.hidden = true;
    if (this.before instanceof HTMLElement) this.before.focus({ preventScroll: true });
  }

  private search(): void {
    const q = this.input.value.trim();
    this.found = q ? [...rank(q, this.commands, MAX - 1), this.fallback(q)] : this.commands.filter((c) => c.upfront);
    this.at = 0;
    this.render(!q);
  }

  private render(grouped: boolean): void {
    const nodes: Node[] = [];
    let section = '';
    this.found.forEach((c, i) => {
      if (grouped && c.section !== section) {
        section = c.section;
        nodes.push(h('div', { class: 'verglas-cmd-section', role: 'presentation' }, section));
      }
      const face = h('span', { class: 'verglas-cmd-face', 'aria-hidden': 'true' });
      if (c.art) {
        const img = h('img', { alt: '', decoding: 'async' });
        img.src = artAtSize(c.art, 80);
        face.append(img);
      } else if (c.icon) face.append(icon(c.icon));
      const row = h(
        'div',
        { class: 'verglas-cmd-row', role: 'option', id: `verglas-cmd-${i}`, 'aria-selected': 'false' },
        face,
        h('span', { class: 'verglas-cmd-title' }, c.title),
        c.detail ? h('span', { class: 'verglas-cmd-detail' }, c.detail) : null,
        c.keys ? h('kbd', {}, c.keys) : null,
      );
      row.addEventListener('pointermove', () => this.at !== i && this.select(i, false));
      row.addEventListener('click', () => this.run(i));
      nodes.push(row);
    });
    this.results.replaceChildren(...nodes);
    this.select(0, true);
  }

  private select(i: number, scroll: boolean): void {
    this.at = i;
    const rows = this.results.querySelectorAll<HTMLElement>('.verglas-cmd-row');
    rows.forEach((r, k) => r.setAttribute('aria-selected', String(k === i)));
    if (rows[i]) this.input.setAttribute('aria-activedescendant', rows[i].id);
    else this.input.removeAttribute('aria-activedescendant');
    if (scroll) rows[i]?.scrollIntoView({ block: 'nearest' });
  }

  private run(i: number): void {
    const c = this.found[i];
    if (!c) return;
    // Closed first, so the command finds the page awake and can take the focus itself.
    this.close();
    c.run();
  }

  private onKey(e: KeyboardEvent): void {
    // What's typed here isn't meant for YouTube Music's shortcuts.
    e.stopPropagation();
    const n = this.found.length;
    const act: Record<string, () => void> = {
      Escape: () => this.close(),
      Enter: () => this.run(this.at),
      ArrowDown: () => n && this.select((this.at + 1) % n, true),
      ArrowUp: () => n && this.select((this.at - 1 + n) % n, true),
      Tab: () => n && this.select((this.at + (e.shiftKey ? -1 : 1) + n) % n, true),
    };
    // An Enter that confirms a Japanese or Hindi keyboard's suggestion isn't a choice from the list.
    if (e.isComposing || !act[e.key]) return;
    e.preventDefault();
    act[e.key]();
  }
}
