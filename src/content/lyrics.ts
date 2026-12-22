import { DURATION_TOLERANCE, lineAt, parseLyrics, type LyricLine, type Lyrics } from '../shared/lyrics.ts';
import { MSG } from '../shared/player.ts';
import { h } from './dom.ts';
import { isPlaying, media, seek, songLength, type Track } from './track.ts';

export type LyricsState = Lyrics | { kind: 'loading' } | { kind: 'off' };

/** Lines light up this much early, so the eye lands on a line as it's sung rather than after. */
const LEAD = 0.2;

/** Looks up lyrics once per song and shares them with every view. */
export class LyricsStore {
  state: LyricsState = { kind: 'off' };
  private enabled = false;
  private track: Track | null = null;
  private seq = 0;
  private queried = 0;
  private rechecked = false;
  private readonly listeners = new Set<(s: LyricsState) => void>();

  constructor() {
    // The bar can show the new title while it still shows the old song's length; a lookup made then is redone with the real one.
    document.addEventListener('timeupdate', () => this.recheck(), true);
  }

  private recheck(): void {
    const k = this.state.kind;
    if (this.rechecked || !this.track?.title || k === 'off' || k === 'loading') return;
    const d = songLength();
    if (!d || Math.abs(d - this.queried) <= DURATION_TOLERANCE) return;
    this.rechecked = true;
    this.load();
  }

  subscribe(fn: (s: LyricsState) => void): () => void {
    this.listeners.add(fn);
    fn(this.state);
    return () => this.listeners.delete(fn);
  }

  setEnabled(on: boolean): void {
    if (on === this.enabled) return;
    this.enabled = on;
    this.load();
  }

  setTrack(t: Track | null): void {
    // Not the track key: it includes the art, which the bar fills in a moment after the title.
    if (t?.title === this.track?.title && t?.artist === this.track?.artist) return;
    this.track = t;
    this.rechecked = false;
    this.load();
  }

  retry(): void {
    this.load();
  }

  private set(s: LyricsState): void {
    this.state = s;
    for (const fn of this.listeners) fn(s);
  }

  private load(): void {
    const seq = ++this.seq;
    const t = this.track;
    if (!this.enabled || !t?.title) return this.set({ kind: 'off' });
    this.set({ kind: 'loading' });
    void (async () => {
      // The bar shows the new title a moment before its length catches up.
      await new Promise((r) => window.setTimeout(r, 700));
      if (seq !== this.seq) return;
      const query = { title: t.title, artist: t.artist, album: t.album, duration: songLength() };
      this.queried = query.duration;
      let lyrics: Lyrics;
      try {
        const res: unknown = await chrome.runtime.sendMessage({ type: MSG.lyrics, query });
        lyrics = parseLyrics(res && typeof res === 'object' ? (res as { lyrics?: unknown }).lyrics : undefined);
      } catch (err: unknown) {
        console.warn('Frost: lyrics request failed', err);
        lyrics = { kind: 'error' };
      }
      if (seq === this.seq) this.set(lyrics);
    })();
  }
}

/**
 * Synced lyrics in the Apple Music manner: the sung line bright, the rest soft
 * and blurred with distance, scrolling itself unless you scroll, click a line to jump.
 */
export class LyricsView {
  readonly el: HTMLElement;
  private lines: LyricLine[] = [];
  private rows: HTMLElement[] = [];
  private current = -2;
  private raf = 0;
  private browsingUntil = 0;
  private readonly unsubscribe: () => void;
  private readonly onPlayState = () => this.loop();
  private readonly onSeeked = () => this.tick(true);

  constructor(private readonly store: LyricsStore) {
    this.el = h('div', { class: 'frost-lyrics', role: 'region', 'aria-label': 'Lyrics' });
    const browse = () => {
      this.browsingUntil = performance.now() + 3500;
      this.el.classList.add('is-browsing');
    };
    this.el.addEventListener('wheel', browse, { passive: true });
    this.el.addEventListener('touchmove', browse, { passive: true });
    this.el.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'].includes(e.key)) browse();
    });
    document.addEventListener('play', this.onPlayState, true);
    document.addEventListener('pause', this.onPlayState, true);
    document.addEventListener('seeked', this.onSeeked, true);
    this.unsubscribe = store.subscribe((s) => this.render(s));
  }

  destroy(): void {
    this.unsubscribe();
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    document.removeEventListener('play', this.onPlayState, true);
    document.removeEventListener('pause', this.onPlayState, true);
    document.removeEventListener('seeked', this.onSeeked, true);
    this.el.remove();
  }

  /** Call after the view is shown, so the sung line is scrolled into place. */
  refresh(): void {
    this.current = -2;
    this.tick(true);
    this.loop();
  }

  private render(s: LyricsState): void {
    this.lines = [];
    this.rows = [];
    this.current = -2;
    this.el.dataset.kind = s.kind;
    this.el.scrollTop = 0;
    const note = (text: string, ...extra: Node[]) => this.el.replaceChildren(h('div', { class: 'frost-ly-note' }, h('p', {}, text), ...extra));
    switch (s.kind) {
      case 'off':
        return note('Lyrics are turned off in Frost’s settings.');
      case 'loading':
        return this.el.replaceChildren(...[64, 82, 48, 74].map((w) => h('div', { class: 'frost-ly-skeleton', style: `width:${w}%` })));
      case 'none':
        return note('No lyrics found for this song.');
      case 'instrumental':
        return note('Instrumental. Enjoy the music.');
      case 'error': {
        const retry = h('button', { type: 'button', class: 'frost-ly-retry' }, 'Try again');
        retry.addEventListener('click', () => this.store.retry());
        return note('Couldn’t reach LRCLIB for lyrics.', retry);
      }
      case 'plain':
        return this.el.replaceChildren(
          ...s.text.split(/\r?\n/).map((ln) => h('p', { class: `frost-ly-line is-plain${ln.trim() ? '' : ' is-gap'}` }, ln)),
          credit(),
        );
      case 'synced':
        this.lines = s.lines;
        this.rows = s.lines.map((ln) => {
          const row = h(
            'button',
            { type: 'button', class: `frost-ly-line${ln.text ? '' : ' is-gap'}`, 'aria-label': ln.text ? undefined : 'Instrumental break' },
            ln.text || h('span', { class: 'frost-ly-dots', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')),
          );
          row.addEventListener('click', () => {
            seek(ln.time);
            this.browsingUntil = 0;
            this.el.classList.remove('is-browsing');
            if (!isPlaying()) media()?.play().catch((err: unknown) => console.warn('Frost: could not resume playback', err));
          });
          return row;
        });
        this.el.replaceChildren(h('div', { class: 'frost-ly-pad' }), ...this.rows, credit(), h('div', { class: 'frost-ly-pad' }));
        this.refresh();
    }
  }

  private loop(): void {
    if (this.raf || !this.lines.length) return;
    const step = () => {
      this.raf = 0;
      if (!this.el.isConnected) return;
      this.tick(false);
      if (isPlaying()) this.raf = requestAnimationFrame(step);
    };
    this.raf = requestAnimationFrame(step);
  }

  private tick(force: boolean): void {
    if (!this.lines.length) return;
    if (this.browsingUntil && performance.now() > this.browsingUntil) {
      this.browsingUntil = 0;
      this.el.classList.remove('is-browsing');
      force = true;
    }
    const i = lineAt(this.lines, (media()?.currentTime ?? 0) + LEAD);
    if (i === this.current && !force) return;
    this.current = i;
    this.rows.forEach((row, k) => {
      const d = k - i;
      row.classList.toggle('is-active', d === 0);
      row.classList.toggle('is-past', d < 0);
      if (d === 0) row.setAttribute('aria-current', 'true');
      else row.removeAttribute('aria-current');
      // Lines further from the sung one blur more, like a shallow depth of field.
      row.style.setProperty('--frost-ly-d', String(Math.min(4, Math.abs(d))));
    });
    if (this.browsingUntil || !this.el.clientHeight) return;
    const row = this.rows[Math.max(0, i)];
    const top = row.offsetTop - this.el.clientHeight * 0.36 + row.offsetHeight / 2;
    const smooth = !force && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.el.scrollTo({ top: Math.max(0, top), behavior: smooth ? 'smooth' : 'instant' });
  }
}

function credit(): HTMLElement {
  return h('p', { class: 'frost-ly-credit' }, 'Lyrics from LRCLIB');
}

/** The line being sung and the next one, for small spaces like the mini player. */
export function currentLines(s: LyricsState): { now: string; next: string } | null {
  if (s.kind !== 'synced') return null;
  const i = lineAt(s.lines, (media()?.currentTime ?? 0) + LEAD);
  const at = (k: number) => s.lines[k]?.text ?? '';
  return { now: i < 0 ? '' : at(i) || '♪', next: at(i + 1) };
}
