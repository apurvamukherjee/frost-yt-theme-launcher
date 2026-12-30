import { artAtSize } from '../shared/art.ts';
import { spring } from '../shared/spring.ts';
import { h } from './dom.ts';
import { LiveLine } from './live-line.ts';
import type { LyricsStore } from './lyrics.ts';
import { calm } from './sung-line.ts';
import { isPlaying, readQueue } from './track.ts';

const STRETCH = spring(230, 24);

/** The line being sung, floating just above the dock. Click it for the full lyrics. */
export class Caption {
  readonly el: HTMLButtonElement;
  private enabled = false;
  private text = '';
  private width = 0;
  private readonly line: LiveLine;

  constructor(store: LyricsStore, onOpen: () => void) {
    this.el = h('button', { id: 'verglas-caption', type: 'button', title: 'Open lyrics', hidden: true });
    this.line = new LiveLine(store, (now) => this.say(now));
    this.el.append(this.line.el);
    this.el.addEventListener('click', onOpen);
    for (const e of ['play', 'pause', 'ended']) document.addEventListener(e, () => this.sync(), true);
  }

  setEnabled(on: boolean): void {
    this.enabled = on;
    this.line.setOn(on);
    this.sync();
  }

  private sync(): void {
    this.el.hidden = !this.text || !this.enabled || !isPlaying();
  }

  /** The pill stretches to fit each new line rather than snapping to it. */
  private say(text: string): void {
    const from = this.el.hidden ? 0 : this.width;
    this.text = text;
    this.sync();
    if (!text) return;
    this.el.setAttribute('aria-label', `Lyrics: ${text}. Open lyrics`);
    this.width = this.el.offsetWidth;
    if (from && this.width && from !== this.width && !calm()) this.el.animate({ width: [`${from}px`, `${this.width}px`] }, { duration: STRETCH.ms, easing: STRETCH.easing });
  }
}

/** A card above the next button showing the song that plays next. */
export function watchPeek(isOn: () => boolean): void {
  const card = h('div', { id: 'verglas-peek', role: 'tooltip', hidden: true });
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
      h('span', { class: 'verglas-peek-text' }, h('small', {}, 'Up next'), h('strong', {}, next.title), h('span', {}, next.artist)),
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
