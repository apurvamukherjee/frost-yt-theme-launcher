import {
  DURATION_TOLERANCE,
  lineAt,
  lineLength,
  NUDGES_KEY,
  nudged,
  parseLyrics,
  parseNudges,
  songKey,
  withIntro,
  withNudge,
  type LyricLine,
  type Lyrics,
  type LyricsQuery,
  type Nudges,
} from '../shared/lyrics.ts';
import { MSG } from '../shared/player.ts';
import { romanizeAll } from '../shared/romanize.ts';
import { h, icon, ICONS } from './dom.ts';
import { isPlaying, media, readQueue, seek, songLength, type Track } from './track.ts';
import { canTranslate, LyricsTranslator, type TranslateStatus } from './translate.ts';

export type LyricsState = Lyrics | { kind: 'loading' } | { kind: 'off' };

/** Lines light up this much early, so the eye lands on a line as it's sung rather than after. */
const LEAD = 0.2;
/** The next song's lyrics are fetched this long before it starts, in seconds. */
const AHEAD = 30;

/** Ways to read the words besides the script they're written in. */
export interface Readings {
  romanize: boolean;
  translate: boolean;
}

/** Looks up lyrics once per song and shares them, with their timing and readings, with every view. */
export class LyricsStore {
  state: LyricsState = { kind: 'off' };
  /** Seconds this song's lyrics are moved by; positive shows them later. */
  nudge = 0;
  readings: Readings = { romanize: false, translate: false };
  /** The lines in Latin letters, when this song's script is one Frost can read. */
  roman: (string | null)[] | null = null;
  translated: (string | undefined)[] = [];
  translation: TranslateStatus = { is: 'off' };

  private enabled = false;
  private track: Track | null = null;
  private seq = 0;
  private queried = 0;
  private rechecked = false;
  /** The bar still shows the last song's length until about now. */
  private settledAt = 0;
  private ahead: { key: string; duration: number; lyrics: Lyrics } | null = null;
  private lookedAhead = false;
  private nudges: Nudges = {};
  private readonly translator = new LyricsTranslator();
  private readonly listeners = new Set<() => void>();

  constructor() {
    document.addEventListener(
      'timeupdate',
      () => {
        this.recheck();
        this.lookAhead();
      },
      true,
    );
    chrome.storage.local
      .get(NUDGES_KEY)
      .then((got) => {
        this.nudges = parseNudges(got[NUDGES_KEY]);
        this.nudge = this.nudgeFor(this.track);
        this.tell();
      })
      .catch((err: unknown) => console.warn('Frost: could not read lyric timings', err));
  }

  /** Where the song is, on the lyrics' own clock. */
  time(): number {
    return (media()?.currentTime ?? 0) + LEAD - this.nudge;
  }

  /** Jump the song to a line. */
  jump(line: LyricLine): void {
    seek(line.time + this.nudge);
  }

  subscribe(fn: () => void): void {
    this.listeners.add(fn);
    fn();
  }

  unsubscribe(fn: () => void): void {
    this.listeners.delete(fn);
  }

  setEnabled(on: boolean): void {
    if (on === this.enabled) return;
    this.enabled = on;
    this.load();
  }

  setTrack(t: Track | null): void {
    // Not the track key: it includes the art, which the bar fills in a moment after the title.
    if (t?.title === this.track?.title && t?.artist === this.track?.artist && t?.ad === this.track?.ad) return;
    this.track = t;
    this.rechecked = false;
    this.lookedAhead = false;
    this.nudge = this.nudgeFor(t);
    this.load();
  }

  /** `clicked` when the listener just asked for it on the page, which lets Chrome download a language. */
  setReadings(r: Readings, clicked = false): void {
    const translate = r.translate !== this.readings.translate || (clicked && r.translate);
    this.readings = { ...r };
    if (translate) this.startTranslating(clicked);
    this.tell();
  }

  retry(): void {
    this.load();
  }

  /** Move this song's lyrics a quarter second earlier or later, or put them back. Remembered for next time. */
  setNudge(dir: -1 | 1 | 'reset'): void {
    if (!this.track) return;
    this.nudge = dir === 'reset' ? 0 : nudged(this.nudge, dir);
    this.nudges = withNudge(this.nudges, songKey(this.track.title, this.track.artist), this.nudge);
    chrome.storage.local.set({ [NUDGES_KEY]: this.nudges }).catch((err: unknown) => console.warn('Frost: could not save the lyric timing', err));
    this.tell();
  }

  private nudgeFor(t: Track | null): number {
    return t ? (this.nudges[songKey(t.title, t.artist)] ?? 0) : 0;
  }

  /** The bar can show the new title while it still shows the old song's length; a lookup made then is redone with the real one. */
  private recheck(): void {
    const k = this.state.kind;
    if (this.rechecked || !this.track?.title || k === 'off' || k === 'loading' || performance.now() < this.settledAt) return;
    const d = songLength();
    if (!d || Math.abs(d - this.queried) <= DURATION_TOLERANCE) return;
    this.rechecked = true;
    this.load();
  }

  /** Near the end of a song, fetch the next one's lyrics, so they're there as it starts. */
  private lookAhead(): void {
    if (this.lookedAhead || !this.enabled || !this.track || this.track.ad) return;
    const m = media();
    const left = m ? m.duration - m.currentTime : NaN;
    if (!(left < AHEAD)) return;
    this.lookedAhead = true;
    const { items, current } = readQueue();
    const next = current >= 0 ? items[current + 1] : undefined;
    // Without its length there's no telling a live version from the album's.
    if (!next?.title || !next.duration) return;
    void this.ask({ title: next.title, artist: next.artist, album: '', duration: next.duration }).then((lyrics) => {
      if (lyrics.kind !== 'error') this.ahead = { key: songKey(next.title, next.artist), duration: next.duration, lyrics };
    });
  }

  private async ask(query: LyricsQuery): Promise<Lyrics> {
    try {
      const res: unknown = await chrome.runtime.sendMessage({ type: MSG.lyrics, query });
      return parseLyrics(res && typeof res === 'object' ? (res as { lyrics?: unknown }).lyrics : undefined);
    } catch (err: unknown) {
      console.warn('Frost: lyrics request failed', err);
      return { kind: 'error' };
    }
  }

  private tell(): void {
    for (const fn of this.listeners) fn();
  }

  private set(s: LyricsState): void {
    if (s.kind === 'synced') s = { ...s, lines: withIntro(s.lines) };
    this.state = s;
    this.roman = romanizeAll(this.lines());
    this.startTranslating(false);
    this.tell();
  }

  /** The words, line by line, timed or not. */
  lines(): string[] {
    if (this.state.kind === 'synced') return this.state.lines.map((l) => l.text);
    return this.state.kind === 'plain' ? this.state.text.split(/\r?\n/) : [];
  }

  private startTranslating(clicked: boolean): void {
    this.translator.stop();
    this.translated = [];
    this.translation = { is: 'off' };
    const lines = this.lines();
    if (!this.readings.translate || !canTranslate() || !lines.length) return;
    this.translator
      .start(
        lines,
        clicked,
        (s) => {
          this.translation = s;
          this.tell();
        },
        (i, text) => {
          this.translated[i] = text;
          this.tell();
        },
      )
      .catch((err: unknown) => {
        console.warn('Frost: could not translate the lyrics', err);
        this.translation = { is: 'unavailable' };
        this.tell();
      });
  }

  private load(): void {
    const seq = ++this.seq;
    const t = this.track;
    if (!this.enabled || !t?.title || t.ad) return this.set({ kind: 'off' });
    const ready = this.ahead?.key === songKey(t.title, t.artist) && !this.rechecked ? this.ahead : null;
    this.ahead = null;
    if (ready) {
      this.queried = ready.duration;
      this.settledAt = performance.now() + 2000;
      return this.set(ready.lyrics);
    }
    this.set({ kind: 'loading' });
    void (async () => {
      // The bar shows the new title a moment before its length catches up.
      await new Promise((r) => window.setTimeout(r, 700));
      if (seq !== this.seq) return;
      this.queried = songLength();
      const lyrics = await this.ask({ title: t.title, artist: t.artist, album: t.album, duration: this.queried });
      if (seq === this.seq) this.set(lyrics);
    })();
  }
}

/** What a view needs from the settings when one of its own buttons changes them. */
export type SaveReadings = (r: Readings) => void;

/**
 * Synced lyrics in the Apple Music manner: the sung line bright, the rest soft
 * and blurred with distance, scrolling itself unless you scroll, click a line to jump.
 */
export class LyricsView {
  readonly el: HTMLElement;
  private readonly scroller = h('div', { class: 'frost-ly-scroll' });
  private readonly tools = h('div', { class: 'frost-ly-tools', role: 'toolbar', 'aria-label': 'Lyrics options' });
  private lines: LyricLine[] = [];
  private rows: HTMLElement[] = [];
  private shown: LyricsState | null = null;
  private current = -2;
  private timer = 0;
  private visible = false;
  private browsingUntil = 0;
  private toolsShown = '';

  constructor(
    private readonly store: LyricsStore,
    private readonly save: SaveReadings,
  ) {
    this.el = h('div', { class: 'frost-lyrics', role: 'region', 'aria-label': 'Lyrics' }, this.scroller, this.tools);
    const browse = () => {
      this.browsingUntil = performance.now() + 3500;
      this.el.classList.add('is-browsing');
      this.follow();
    };
    this.scroller.addEventListener('wheel', browse, { passive: true });
    this.scroller.addEventListener('touchmove', browse, { passive: true });
    this.scroller.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'].includes(e.key)) browse();
    });
    for (const e of ['play', 'pause', 'ratechange']) document.addEventListener(e, () => this.follow(), true);
    document.addEventListener('seeked', () => this.refresh(), true);
    // Nothing runs while the lyrics are out of sight.
    new IntersectionObserver(([e]) => {
      this.visible = e.isIntersecting;
      if (this.visible) this.refresh();
      else this.follow();
    }).observe(this.el);
    store.subscribe(() => this.sync());
  }

  /** Put the sung line in place at once, without an animated scroll. */
  refresh(): void {
    this.current = -2;
    this.follow(true);
  }

  private sync(): void {
    if (this.store.state !== this.shown) this.render(this.store.state);
    this.paintReadings();
    this.renderTools();
    this.follow();
  }

  private render(s: LyricsState): void {
    this.shown = s;
    this.lines = [];
    this.rows = [];
    this.current = -2;
    this.el.dataset.kind = s.kind;
    this.scroller.scrollTop = 0;
    const note = (text: string, ...extra: Node[]) => this.scroller.replaceChildren(h('div', { class: 'frost-ly-note' }, h('p', {}, text), ...extra));
    switch (s.kind) {
      case 'off':
        return note('No lyrics to show right now.');
      case 'loading':
        return this.scroller.replaceChildren(...[64, 82, 48, 74].map((w) => h('div', { class: 'frost-ly-skeleton', style: `width:${w}%` })));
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
        this.rows = this.store.lines().map((ln) => h('p', { class: `frost-ly-line is-plain${ln.trim() ? '' : ' is-gap'}` }, h('span', {}, ln)));
        return this.scroller.replaceChildren(...this.rows, credit());
      case 'synced':
        this.lines = s.lines;
        this.rows = s.lines.map((ln) => {
          const row = h(
            'button',
            { type: 'button', class: `frost-ly-line${ln.text ? '' : ' is-gap'}`, 'aria-label': ln.text ? undefined : 'Instrumental break' },
            ln.text ? h('span', {}, ln.text) : h('span', { class: 'frost-ly-dots', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')),
          );
          row.addEventListener('click', () => {
            this.store.jump(ln);
            this.browsingUntil = 0;
            this.el.classList.remove('is-browsing');
            if (!isPlaying()) media()?.play().catch((err: unknown) => console.warn('Frost: could not resume playback', err));
          });
          return row;
        });
        this.scroller.replaceChildren(h('div', { class: 'frost-ly-pad' }), ...this.rows, credit(), h('div', { class: 'frost-ly-pad' }));
    }
  }

  /** The smaller lines under each lyric: Latin letters, and the translation. */
  private paintReadings(): void {
    const { readings, roman, translated } = this.store;
    this.rows.forEach((row, i) => {
      for (const [kind, text] of [
        ['roman', readings.romanize ? roman?.[i] : null],
        ['translation', readings.translate ? translated[i] : null],
      ] as const) {
        const had = row.querySelector<HTMLElement>(`.is-${kind}`);
        if (!text) had?.remove();
        else if (had) {
          if (had.textContent !== text) had.textContent = text;
        } else {
          const sub = h('span', { class: `frost-ly-sub is-${kind}` }, text);
          if (kind === 'translation') sub.lang = navigator.language;
          row.append(sub);
        }
      }
    });
  }

  private renderTools(): void {
    const { state, readings, roman, translation, nudge } = this.store;
    const now = JSON.stringify([state.kind, readings, !!roman, translation, nudge]);
    if (now === this.toolsShown) return;
    this.toolsShown = now;
    const words = state.kind === 'synced' || state.kind === 'plain';
    const toggle = (label: string, title: string, on: boolean, face: Node | string, change: Partial<Readings>) => {
      const b = h('button', { type: 'button', class: 'frost-ly-tool', 'aria-pressed': String(on), 'aria-label': label, title }, face);
      b.addEventListener('click', () => {
        const next = { ...readings, ...change };
        this.store.setReadings(next, true);
        this.save(next);
      });
      return b;
    };
    const tools: Node[] = [];
    if (words && roman) tools.push(toggle('Latin letters', 'Show the words in Latin letters', readings.romanize, 'Aa', { romanize: !readings.romanize }));
    if (words && canTranslate()) {
      const asking = readings.translate && translation.is === 'ask';
      const on = readings.translate && !asking && translation.is !== 'unavailable';
      const title =
        translation.is === 'unavailable' ? 'No translation needed, or none that Chrome can do, for this song' : asking ? 'Download this language once and translate' : on ? 'Hide the translation' : 'Translate the lyrics on this computer';
      const b = toggle('Translation', title, on, icon(ICONS.translate), { translate: asking || !readings.translate });
      if (translation.is === 'loading') b.append(h('span', {}, `${Math.round(translation.progress * 100)}%`));
      b.disabled = translation.is === 'unavailable';
      tools.push(b);
    }
    if (state.kind === 'synced') {
      const move = (dir: -1 | 1, sign: string, label: string) => {
        const b = h('button', { type: 'button', class: 'frost-ly-tool', 'aria-label': label, title: label }, sign);
        b.addEventListener('click', () => this.store.setNudge(dir));
        return b;
      };
      const reset = h('button', { type: 'button', class: 'frost-ly-tool is-value', title: 'Lyric timing. Click to reset', disabled: !nudge }, nudge ? `${nudge > 0 ? '+' : '−'}${Math.abs(nudge)} s` : 'In time');
      reset.addEventListener('click', () => this.store.setNudge('reset'));
      tools.push(h('span', { class: 'frost-ly-nudge', role: 'group', 'aria-label': 'Lyric timing' }, move(-1, '−', 'Show the lyrics earlier'), reset, move(1, '+', 'Show the lyrics later')));
    }
    // Rebuilding the buttons would drop the keyboard's place among them.
    const focused = [...this.tools.querySelectorAll('button')].indexOf(document.activeElement as HTMLButtonElement);
    this.tools.replaceChildren(...tools);
    if (focused >= 0) this.tools.querySelectorAll('button')[focused]?.focus();
  }

  /** Light the line being sung, then sleep until the next one is due. */
  private follow(force = false): void {
    window.clearTimeout(this.timer);
    if (!this.visible || !this.lines.length) return;
    this.tick(force);
    if (!isPlaying() && !this.browsingUntil) return;
    const next = this.lines[this.current + 1];
    const wait = next && isPlaying() ? ((next.time - this.store.time()) / (media()?.playbackRate || 1)) * 1000 : 5000;
    const browse = this.browsingUntil ? this.browsingUntil - performance.now() : 5000;
    this.timer = window.setTimeout(() => this.follow(), Math.max(16, Math.min(wait, browse, 5000)));
  }

  private tick(force: boolean): void {
    if (this.browsingUntil && performance.now() >= this.browsingUntil) {
      this.browsingUntil = 0;
      this.el.classList.remove('is-browsing');
      force = true;
    }
    const now = this.store.time();
    const i = lineAt(this.lines, now);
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
    const row = this.rows[Math.max(0, i)];
    if (i >= 0 && row.classList.contains('is-gap')) {
      // The three dots fill as the break runs down, so you can see the singing coming.
      const rate = media()?.playbackRate || 1;
      row.style.setProperty('--frost-gap', `${(lineLength(this.lines, i) ?? 6) / rate}s`);
      row.style.setProperty('--frost-gap-at', `${(this.lines[i].time - now) / rate}s`);
    }
    if (this.browsingUntil || !this.scroller.clientHeight) return;
    const top = row.offsetTop - this.scroller.clientHeight * 0.36 + row.offsetHeight / 2;
    const smooth = !force && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.scroller.scrollTo({ top: Math.max(0, top), behavior: smooth ? 'smooth' : 'instant' });
  }
}

function credit(): HTMLElement {
  return h('p', { class: 'frost-ly-credit' }, 'Lyrics from LRCLIB');
}

/** Seconds the last line stays up in small spaces once it has begun. */
const LAST_LINE = 12;

/** The line being sung and the next one, for small spaces like the mini player. */
export function currentLines(store: LyricsStore): { now: string; next: string } | null {
  const s = store.state;
  if (s.kind !== 'synced') return null;
  const t = store.time();
  const i = lineAt(s.lines, t);
  if (i === s.lines.length - 1 && t - (s.lines[i]?.time ?? 0) > LAST_LINE) return { now: '', next: '' };
  const at = (k: number) => (store.readings.romanize && store.roman?.[k]) || (s.lines[k]?.text ?? '');
  return { now: i < 0 ? '' : at(i) || '♪', next: at(i + 1) };
}
