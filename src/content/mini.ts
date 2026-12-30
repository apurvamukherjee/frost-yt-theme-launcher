import { artAtSize } from '../shared/art.ts';
import { cssUrl, h } from './dom.ts';
import { heartGlyph, playGlyph, runHeart, runPress, runSkip, skipGlyph } from './glyphs.ts';
import { LiveLine } from './live-line.ts';
import type { LyricsStore } from './lyrics.ts';
import miniCss from './mini.css';
import motionCss from './motion.css';
import { SeekBar } from './seek-bar.ts';
import { isPlaying, like, likeState, press, readTrack, type Track } from './track.ts';

interface DocumentPip {
  requestWindow(options?: { width?: number; height?: number }): Promise<Window>;
  readonly window: Window | null;
}

/** Chrome's Document Picture-in-Picture, if this browser has it. */
function docPip(): DocumentPip | null {
  const v: unknown = Reflect.get(window, 'documentPictureInPicture');
  return v && typeof v === 'object' && 'requestWindow' in v ? (v as DocumentPip) : null;
}

/**
 * An always-on-top mini player in its own small window. Chrome only opens one
 * in answer to a click or key press on the page, so it starts from the dock
 * button or ⌥⇧M, never from the popup.
 */
export class MiniPlayer {
  private win: Window | null = null;
  private els: {
    root: HTMLElement;
    bg: HTMLElement;
    img: HTMLImageElement;
    title: HTMLElement;
    artist: HTMLElement;
    next: HTMLElement;
    prev: HTMLButtonElement;
    play: HTMLButtonElement;
    skip: HTMLButtonElement;
    like: HTMLButtonElement;
  } | null = null;
  private vars: Record<string, string> = {};
  private liked: boolean | null | undefined;
  private readonly line: LiveLine;
  private readonly seek: SeekBar;

  constructor(lyrics: LyricsStore) {
    this.line = new LiveLine(lyrics, (now, next) => {
      this.els?.root.classList.toggle('has-lyric', !!now);
      if (this.els) this.els.next.textContent = next;
    });
    this.line.setOn(false);
    this.seek = new SeekBar((seconds) => lyrics.wordsAt(seconds));
    for (const e of ['play', 'pause']) document.addEventListener(e, () => this.playState(), true);
    document.addEventListener('timeupdate', () => this.likeState(), true);
  }

  static get supported(): boolean {
    return docPip() !== null;
  }

  get isOpen(): boolean {
    return this.win !== null;
  }

  async toggle(): Promise<void> {
    if (this.win) return this.close();
    const pip = docPip();
    if (!pip) return;
    const win = await pip.requestWindow({ width: 320, height: 420 });
    this.win = win;
    const doc = win.document;
    doc.title = 'Verglas by Apurva';
    const style = doc.createElement('style');
    style.textContent = `${fonts()}${motionCss}${miniCss}`;
    doc.head.append(style);
    doc.body.append(this.build());
    this.paint(this.vars);
    this.update(readTrack());
    this.line.setOn(true);
    this.seek.setOn(true);
    doc.addEventListener('keydown', (e) => this.onKey(e));
    win.addEventListener('pagehide', () => this.teardown(), { once: true });
  }

  close(): void {
    this.win?.close();
    this.teardown();
  }

  /** The page's palette variables, so the mini player wears the same colours. */
  paint(vars: Record<string, string>): void {
    this.vars = vars;
    const root = this.win?.document.documentElement;
    if (root) for (const [k, v] of Object.entries(vars)) root.style.setProperty(k, v);
  }

  update(t: Track | null): void {
    const e = this.els;
    if (!e) return;
    e.title.textContent = t?.title || 'Nothing playing';
    e.artist.textContent = t?.artist || 'Play something on YouTube Music';
    if (t?.art) {
      e.img.src = artAtSize(t.art, 600);
      e.bg.style.backgroundImage = cssUrl(artAtSize(t.art, 120));
    } else {
      e.img.removeAttribute('src');
      e.bg.style.backgroundImage = 'none';
    }
    if (this.win) this.win.document.title = t?.title ? `${t.title} · Verglas by Apurva` : 'Verglas by Apurva';
    this.likeState();
    this.playState();
  }

  private teardown(): void {
    this.line.setOn(false);
    this.seek.setOn(false);
    this.win = null;
    this.els = null;
    this.liked = undefined;
  }

  private build(): HTMLElement {
    const btn = (cls: string, label: string, face: Node, onClick: (b: HTMLButtonElement) => void) => {
      const b = h('button', { class: `verglas-key ${cls}`, type: 'button', 'aria-label': label, title: label }, face);
      b.addEventListener('click', () => {
        runPress(b);
        onClick(b);
      });
      return b;
    };
    const bg = h('div', { class: 'bg', 'aria-hidden': 'true' });
    const img = h('img', { alt: '', draggable: 'false' });
    const title = h('p', { class: 'title' });
    const artist = h('p', { class: 'artist' });
    const next = h('p', { class: 'line-next' });
    const skipTo = (which: 'prev' | 'next') => (b: HTMLButtonElement) => {
      runSkip(b);
      press(which);
    };
    const prev = btn('is-skip', 'Previous', skipGlyph(true), skipTo('prev'));
    const play = btn('is-play', 'Play', playGlyph(), () => press('play'));
    const skip = btn('is-skip', 'Next', skipGlyph(), skipTo('next'));
    const likeBtn = btn('is-tool is-like', 'Like', heartGlyph(), () => {
      like();
      window.setTimeout(() => {
        this.likeState();
        runHeart(likeBtn, !!this.liked);
      }, 300);
    });
    const root = h(
      'main',
      { class: 'mini' },
      bg,
      h('div', { class: 'art' }, img),
      h('div', { class: 'meta' }, h('div', { class: 'text' }, title, artist), likeBtn),
      h('div', { class: 'lyric', 'aria-live': 'off' }, this.line.el, next),
      this.seek.el,
      h('div', { class: 'ctls' }, prev, play, skip),
    );
    this.els = { root, bg, img, title, artist, next, prev, play, skip, like: likeBtn };
    return root;
  }

  private likeState(): void {
    const e = this.els;
    if (!e) return;
    const liked = likeState();
    if (liked === this.liked) return;
    this.liked = liked;
    e.like.hidden = liked === null;
    e.like.setAttribute('aria-pressed', String(!!liked));
    e.like.title = liked ? 'Remove like' : 'Like';
  }

  private playState(): void {
    const e = this.els;
    if (!e) return;
    const playing = isPlaying();
    e.root.classList.toggle('is-playing', playing);
    e.play.classList.toggle('is-on', playing);
    e.play.setAttribute('aria-label', playing ? 'Pause' : 'Play');
    e.play.title = playing ? 'Pause' : 'Play';
  }

  private onKey(e: KeyboardEvent): void {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const keys: Record<string, () => void> = {
      Space: () => e.repeat || this.els?.play.click(),
      ArrowLeft: () => this.els?.prev.click(),
      ArrowRight: () => this.els?.skip.click(),
    };
    const fn = keys[e.code];
    // Elements here belong to the mini player's window, so instanceof checks against this page fail.
    const t: unknown = e.target;
    const target = t && typeof t === 'object' && 'closest' in t && typeof t.closest === 'function' ? (t as Element) : null;
    // Space plays and pauses even after a click has left the focus on another button; a focused slider owns the arrows.
    if (e.code !== 'Space' && target?.closest('button, input')) return;
    if (fn) {
      e.preventDefault();
      fn();
    }
  }
}

/** The mini player's window is a page of its own, so it needs Verglas's typeface brought in. */
const fonts = (): string => `@font-face { font-family: 'Verglas Figtree'; src: url('${chrome.runtime.getURL('fonts/figtree-latin-wght-normal.woff2')}') format('woff2'); font-weight: 300 900; }\n`;
