import { artAtSize, formatTime } from '../shared/art.ts';
import { cssUrl, h, icon, ICONS } from './dom.ts';
import { currentLines, type LyricsStore } from './lyrics.ts';
import miniCss from './mini.css';
import { isPlaying, like, likeState, media, press, readTrack, seek, type Track } from './track.ts';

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
    line: HTMLElement;
    next: HTMLElement;
    now: HTMLElement;
    total: HTMLElement;
    bar: HTMLInputElement;
    play: HTMLButtonElement;
    like: HTMLButtonElement;
  } | null = null;
  private vars: Record<string, string> = {};
  private scrubbing = false;
  private liked: boolean | null | undefined;
  private readonly onTime = () => this.progress();
  private readonly onPlay = () => this.playState();

  constructor(private readonly lyrics: LyricsStore) {
    lyrics.subscribe(() => this.progress());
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
    const win = await pip.requestWindow({ width: 320, height: 400 });
    this.win = win;
    const doc = win.document;
    doc.title = 'Frost mini player';
    const style = doc.createElement('style');
    style.textContent = miniCss;
    doc.head.append(style);
    doc.body.append(this.build());
    this.paint(this.vars);
    this.update(readTrack());
    document.addEventListener('timeupdate', this.onTime, true);
    document.addEventListener('play', this.onPlay, true);
    document.addEventListener('pause', this.onPlay, true);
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
    if (this.win) this.win.document.title = t?.title ? `${t.title} · Frost` : 'Frost mini player';
    this.progress();
    this.playState();
  }

  private teardown(): void {
    document.removeEventListener('timeupdate', this.onTime, true);
    document.removeEventListener('play', this.onPlay, true);
    document.removeEventListener('pause', this.onPlay, true);
    this.win = null;
    this.els = null;
    this.liked = undefined;
  }

  private build(): HTMLElement {
    const btn = (cls: string, label: string, path: string, onClick: () => void) => {
      const b = h('button', { class: cls, type: 'button', 'aria-label': label, title: label }, icon(path));
      b.addEventListener('click', onClick);
      return b;
    };
    const bg = h('div', { class: 'bg', 'aria-hidden': 'true' });
    const img = h('img', { alt: '', draggable: 'false' });
    const title = h('p', { class: 'title' });
    const artist = h('p', { class: 'artist' });
    const line = h('p', { class: 'line' });
    const next = h('p', { class: 'line-next' });
    const now = h('span', { class: 'time' }, '0:00');
    const total = h('span', { class: 'time' }, '0:00');
    const bar = h('input', { class: 'bar', type: 'range', min: 0, max: 1000, step: 1, value: 0, 'aria-label': 'Seek' });
    bar.addEventListener('input', () => {
      this.scrubbing = true;
      const d = media()?.duration ?? 0;
      now.textContent = formatTime((Number(bar.value) / 1000) * d);
    });
    bar.addEventListener('change', () => {
      const d = media()?.duration ?? 0;
      seek((Number(bar.value) / 1000) * d);
      this.scrubbing = false;
    });
    const play = btn('ctl play', 'Play', ICONS.play, () => press('play'));
    const likeBtn = btn('ctl like', 'Like', ICONS.like, () => {
      like();
      window.setTimeout(() => this.likeState(), 300);
    });
    const root = h(
      'main',
      { class: 'mini' },
      bg,
      h('div', { class: 'art' }, img),
      h('div', { class: 'meta' }, h('div', { class: 'text' }, title, artist), likeBtn),
      h('div', { class: 'lyric', 'aria-live': 'off' }, line, next),
      h('div', { class: 'track' }, now, bar, total),
      h(
        'div',
        { class: 'ctls' },
        btn('ctl', 'Previous', ICONS.prev, () => press('prev')),
        play,
        btn('ctl', 'Next', ICONS.next, () => press('next')),
      ),
    );
    this.els = { root, bg, img, title, artist, line, next, now, total, bar, play, like: likeBtn };
    return root;
  }

  private progress(): void {
    const e = this.els;
    if (!e) return;
    const m = media();
    const t = m?.currentTime ?? 0;
    const d = m && Number.isFinite(m.duration) ? m.duration : 0;
    if (!this.scrubbing) {
      e.now.textContent = formatTime(t);
      e.bar.value = String(d ? Math.round((t / d) * 1000) : 0);
    }
    e.total.textContent = formatTime(d);
    e.bar.style.setProperty('--fill', `${d ? (t / d) * 100 : 0}%`);
    const lines = currentLines(this.lyrics.state);
    e.root.classList.toggle('has-lyric', !!lines?.now);
    if (lines && e.line.textContent !== lines.now) {
      e.line.textContent = lines.now;
      e.next.textContent = lines.next;
    }
    this.likeState();
  }

  private likeState(): void {
    const e = this.els;
    if (!e) return;
    const liked = likeState();
    if (liked === this.liked) return;
    this.liked = liked;
    e.like.hidden = liked === null;
    e.like.setAttribute('aria-pressed', String(!!liked));
    e.like.replaceChildren(icon(liked ? ICONS.liked : ICONS.like));
    e.like.title = liked ? 'Remove like' : 'Like';
  }

  private playState(): void {
    const e = this.els;
    if (!e) return;
    const playing = isPlaying();
    e.root.classList.toggle('is-playing', playing);
    e.play.replaceChildren(icon(playing ? ICONS.pause : ICONS.play));
    e.play.setAttribute('aria-label', playing ? 'Pause' : 'Play');
    e.play.title = playing ? 'Pause' : 'Play';
  }

  private onKey(e: KeyboardEvent): void {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const keys: Record<string, () => void> = {
      Space: () => press('play'),
      ArrowLeft: () => press('prev'),
      ArrowRight: () => press('next'),
    };
    const fn = keys[e.code];
    // Elements here belong to the mini player's window, so instanceof checks against this page fail.
    const t: unknown = e.target;
    const target = t && typeof t === 'object' && 'closest' in t && typeof t.closest === 'function' ? (t as Element) : null;
    // A focused button already answers Space, and a focused slider owns the arrows.
    if (target?.closest('button, input')) return;
    if (fn) {
      e.preventDefault();
      fn();
    }
  }
}
