import { artAtSize } from '../shared/art.ts';
import { h } from './dom.ts';
import { currentLines, type LyricsStore } from './lyrics.ts';
import { isPlaying, readQueue } from './track.ts';

/** The line being sung, floating just above the dock. Click it for the full lyrics. */
export class Caption {
  readonly el: HTMLButtonElement;
  private enabled = false;
  private shown = '';

  constructor(
    private readonly store: LyricsStore,
    onOpen: () => void,
  ) {
    this.el = h('button', { id: 'frost-caption', type: 'button', title: 'Open lyrics', hidden: true });
    this.el.addEventListener('click', onOpen);
    document.addEventListener('timeupdate', () => this.tick(), true);
    document.addEventListener('pause', () => this.tick(), true);
    store.subscribe(() => this.tick());
  }

  setEnabled(on: boolean): void {
    this.enabled = on;
    this.tick();
  }

  private tick(): void {
    const now = this.enabled && isPlaying() ? (currentLines(this.store.state)?.now ?? '') : '';
    // '♪' marks an instrumental break; the caption steps aside for those.
    const text = now === '♪' ? '' : now;
    this.el.hidden = !text;
    if (!text || text === this.shown) return;
    this.shown = text;
    // A fresh span replays the fade-in for each new line.
    this.el.replaceChildren(h('span', {}, text));
    this.el.setAttribute('aria-label', `Lyrics: ${text}. Open lyrics`);
  }
}

/** A card above the next button showing the song that plays next. */
export function watchPeek(isOn: () => boolean): void {
  const card = h('div', { id: 'frost-peek', role: 'tooltip', hidden: true });
  document.body.append(card);
  const nextButton = (t: EventTarget | null) => (t instanceof Element ? t.closest('ytmusic-player-bar .next-button') : null);
  const show = (btn: Element) => {
    const { items, current } = readQueue();
    const next = current >= 0 ? items[current + 1] : undefined;
    if (!isOn() || !next) return;
    const img = h('img', { alt: '', decoding: 'async' });
    if (next.art) img.src = artAtSize(next.art, 120);
    card.replaceChildren(
      img,
      h('span', { class: 'frost-peek-text' }, h('small', {}, 'Up next'), h('strong', {}, next.title), h('span', {}, next.artist)),
    );
    const r = btn.getBoundingClientRect();
    card.style.left = `${r.left + r.width / 2}px`;
    card.style.bottom = `${window.innerHeight - r.top + 14}px`;
    card.hidden = false;
  };
  const hide = () => {
    card.hidden = true;
  };
  for (const [on, off] of [
    ['pointerover', 'pointerout'],
    ['focusin', 'focusout'],
  ] as const) {
    document.addEventListener(on, (e) => {
      const btn = nextButton(e.target);
      if (btn) show(btn);
    });
    document.addEventListener(off, (e) => {
      if (nextButton(e.target)) hide();
    });
  }
  document.addEventListener('click', hide, true);
}
