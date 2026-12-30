import type { Reading } from '../shared/clock.ts';
import { DURATION_TOLERANCE, NUDGES_KEY, nudged, parseLyrics, parseNudges, songKey, withNudge, type Lyrics, type LyricsQuery, type Nudges } from '../shared/lyrics.ts';
import { phraseAt, score, type Phrase } from '../shared/phrase.ts';
import { MSG } from '../shared/player.ts';
import { spring } from '../shared/spring.ts';
import { LOOK, LOOK_AGAIN, onSong, readSong } from './clock.ts';
import { h, icon, ICONS } from './dom.ts';
import { calm, SungLine } from './sung-line.ts';
import { isPlaying, media, readQueue, seek, songLeft, songLength, type Track } from './track.ts';
import { canTranslate, LyricsTranslator, type TranslateStatus } from './translate.ts';

export type LyricsState = Exclude<Lyrics, { kind: 'synced' }> | { kind: 'synced'; phrases: Phrase[] } | { kind: 'loading' } | { kind: 'off' };

/** The next song's lyrics are fetched this long before it starts, in seconds. */
const AHEAD = 30;

/** How the listener wants the words. */
export interface Readings {
  /** In English letters where there's a way, instead of the script they're written in. */
  englishLetters: boolean;
  /** With a translation under each line. */
  translate: boolean;
}

/** Looks up lyrics once per song and shares them, with their timing and readings, with every view. */
export class LyricsStore {
  state: LyricsState = { kind: 'off' };
  /** Seconds this song's lyrics are moved by; positive shows them later. */
  nudge = 0;
  readings: Readings = { englishLetters: true, translate: false };
  translated: (string | undefined)[] = [];
  translation: TranslateStatus = { is: 'off' };

  private enabled = false;
  /** As they were found, in both scripts when there are two. */
  private found: Lyrics | null = null;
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
      .catch((err: unknown) => console.warn('Verglas: could not read lyric timings', err));
  }

  /** Where the song is, on the lyrics' own clock. */
  song(): Reading {
    const r = readSong();
    return { ...r, t: r.t - this.nudge };
  }

  /** Jump the song to a line. */
  jump(line: Phrase): void {
    seek(line.time + this.nudge);
  }

  /** The words at a point in the song, for looking ahead along the seek bar. */
  wordsAt(seconds: number): string {
    if (this.state.kind !== 'synced') return '';
    return this.state.phrases[phraseAt(this.state.phrases, seconds - this.nudge)]?.text ?? '';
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
    const translate = r.translate !== this.readings.translate || (clicked && r.translate && r.englishLetters === this.readings.englishLetters);
    const letters = r.englishLetters !== this.readings.englishLetters && this.twoScripts;
    this.readings = { ...r };
    if (letters) this.state = this.shape(this.found!);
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
    chrome.storage.local.set({ [NUDGES_KEY]: this.nudges }).catch((err: unknown) => console.warn('Verglas: could not save the lyric timing', err));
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
    const left = songLeft();
    if (left === null || left >= AHEAD) return;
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
      console.warn('Verglas: lyrics request failed', err);
      return { kind: 'error' };
    }
  }

  private tell(): void {
    for (const fn of this.listeners) fn();
  }

  private set(s: Lyrics | { kind: 'loading' } | { kind: 'off' }): void {
    const found = s.kind === 'loading' || s.kind === 'off' ? null : s;
    this.found = found;
    this.state = found ? this.shape(found) : (s as { kind: 'loading' } | { kind: 'off' });
    this.startTranslating(false);
    this.tell();
  }

  /** The words can be had in English letters and in a script of their own. */
  get twoScripts(): boolean {
    const f = this.found;
    return (f?.kind === 'synced' || f?.kind === 'plain') && f.native !== undefined;
  }

  /** Lyrics in the letters the listener wants. */
  private shape(l: Lyrics, english = this.readings.englishLetters): LyricsState {
    if (l.kind === 'synced') return { kind: 'synced', phrases: score((!english && l.native) || l.lines) };
    return l.kind === 'plain' ? { kind: 'plain', text: (!english && l.native) || l.text } : l;
  }

  /** The words showing, line by line, timed or not. */
  lines(): string[] {
    return linesOf(this.state);
  }

  /** The same lines in their own script, which is what a translator can read. */
  private written(): string[] {
    const shown = this.lines();
    const native = this.found && this.twoScripts ? linesOf(this.shape(this.found, false)) : shown;
    return native.length === shown.length ? native : shown;
  }

  private startTranslating(clicked: boolean): void {
    this.translator.stop();
    this.translated = [];
    this.translation = { is: 'off' };
    const lines = this.written();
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
        console.warn('Verglas: could not translate the lyrics', err);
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

function linesOf(s: LyricsState): string[] {
  if (s.kind === 'synced') return s.phrases.map((p) => p.text);
  return s.kind === 'plain' ? s.text.split(/\r?\n/) : [];
}

/** What a view needs from the settings when one of its own buttons changes them. */
export type SaveReadings = (r: Readings) => void;

/** One line in the full view. Untimed words are rows too, with nothing to sing. */
interface Row {
  el: HTMLElement;
  sung: SungLine | null;
  /** How far it is from the current line, as last painted. */
  d: number | null;
}

/** Where in the panel the sung line sits, from the top. */
const EYE = 0.36;
/** Lines glide to their place on a spring, each one a beat after the line before it. */
const GLIDE = spring(105, 18);
const LAG = 34;
/** Lines this far off or further all look the same. */
const FAR = 4;

/**
 * Synced lyrics, full size: the sung line lit and moving, the rest soft and blurred with distance.
 * It scrolls itself unless you scroll, and a click on a line jumps the song there.
 */
export class LyricsView {
  readonly el: HTMLElement;
  private readonly scroller = h('div', { class: 'verglas-ly-scroll' });
  private readonly tools = h('div', { class: 'verglas-ly-tools', role: 'toolbar', 'aria-label': 'Lyrics options' });
  private readonly credit = h('p', { class: 'verglas-ly-credit' }, 'Lyrics from LRCLIB');
  private phrases: Phrase[] = [];
  private rows: Row[] = [];
  private shown: LyricsState | null = null;
  private current = -2;
  private timer = 0;
  private visible = false;
  private browsingUntil = 0;
  private toolsShown = '';
  private readonly glides = new Map<HTMLElement, Animation>();

  constructor(
    private readonly store: LyricsStore,
    private readonly save: SaveReadings,
  ) {
    this.el = h('div', { class: 'verglas-lyrics', role: 'region', 'aria-label': 'Lyrics' }, this.scroller, this.tools);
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
    onSong(() => this.follow());
    // Nothing runs while the lyrics are out of sight.
    new IntersectionObserver(([e]) => {
      this.visible = e.isIntersecting;
      if (this.visible) this.refresh();
      else window.clearTimeout(this.timer);
    }).observe(this.el);
    // A new width wraps the lines differently, and the one being sung has to stay where the eye is.
    new ResizeObserver(() => this.settle('snap')).observe(this.scroller);
    store.subscribe(() => this.sync());
  }

  /** Put the sung line in place at once, without gliding there. */
  refresh(): void {
    this.rows[this.current]?.sung?.rest();
    this.current = -2;
    this.follow('snap');
  }

  private sync(): void {
    if (this.store.state !== this.shown) this.render(this.store.state);
    const taller = this.paintTranslation();
    this.renderTools();
    this.follow();
    if (taller) this.settle('snap');
  }

  private render(s: LyricsState): void {
    this.shown = s;
    this.phrases = [];
    this.rows = [];
    this.glides.clear();
    this.current = -2;
    this.el.dataset.kind = s.kind;
    this.scroller.scrollTop = 0;
    const note = (text: string, ...extra: Node[]) => this.scroller.replaceChildren(h('div', { class: 'verglas-ly-note' }, h('p', {}, text), ...extra));
    switch (s.kind) {
      case 'off':
        return note('No lyrics to show right now.');
      case 'loading':
        return this.scroller.replaceChildren(...[64, 82, 48, 74].map((w) => h('div', { class: 'verglas-ly-skeleton', style: `width:${w}%` })));
      case 'none':
        return note('No lyrics found for this song.');
      case 'instrumental':
        return note('Instrumental. Enjoy the music.');
      case 'error': {
        const retry = h('button', { type: 'button', class: 'verglas-ly-retry' }, 'Try again');
        retry.addEventListener('click', () => this.store.retry());
        return note('Couldn’t reach LRCLIB for lyrics.', retry);
      }
      case 'plain':
        this.rows = this.store.lines().map((ln) => ({ el: h('p', { class: `verglas-ly-line is-plain${ln.trim() ? '' : ' is-gap'}` }, h('span', {}, ln)), sung: null, d: null }));
        return this.scroller.replaceChildren(...this.rows.map((r) => r.el), this.credit);
      case 'synced':
        this.phrases = s.phrases;
        this.rows = s.phrases.map((p) => {
          const sung = new SungLine(p);
          const el = h('button', { type: 'button', class: `verglas-ly-line${p.text ? '' : ' is-gap'}`, 'aria-label': p.text || 'Instrumental break' }, sung.el);
          el.addEventListener('click', () => {
            this.store.jump(p);
            this.browsingUntil = 0;
            this.el.classList.remove('is-browsing');
            if (!isPlaying()) media()?.play().catch((err: unknown) => console.warn('Verglas: could not resume playback', err));
          });
          return { el, sung, d: null };
        });
        this.scroller.replaceChildren(h('div', { class: 'verglas-ly-pad' }), ...this.rows.map((r) => r.el), this.credit, h('div', { class: 'verglas-ly-pad' }));
    }
  }

  /** The smaller line under each lyric. True when that moved any lines. */
  private paintTranslation(): boolean {
    const { readings, translated } = this.store;
    let moved = false;
    this.rows.forEach(({ el }, i) => {
      const text = (readings.translate && translated[i]) || '';
      const had = el.querySelector<HTMLElement>('.verglas-ly-sub');
      if ((had?.textContent ?? '') === text) return;
      moved = true;
      if (!text) had?.remove();
      else if (had) had.textContent = text;
      else {
        const sub = h('span', { class: 'verglas-ly-sub' }, text);
        sub.lang = navigator.language;
        el.append(sub);
      }
      const p = this.phrases[i];
      if (p?.text) el.setAttribute('aria-label', [p.text, text].filter(Boolean).join('. '));
    });
    return moved;
  }

  private renderTools(): void {
    const { state, readings, twoScripts, translation, nudge } = this.store;
    const now = JSON.stringify([state.kind, readings, twoScripts, translation, nudge]);
    if (now === this.toolsShown) return;
    this.toolsShown = now;
    const words = state.kind === 'synced' || state.kind === 'plain';
    const toggle = (label: string, title: string, on: boolean, face: Node | string, change: Partial<Readings>) => {
      const b = h('button', { type: 'button', class: 'verglas-ly-tool', 'aria-pressed': String(on), 'aria-label': label, title }, face);
      b.addEventListener('click', () => {
        const next = { ...readings, ...change };
        this.store.setReadings(next, true);
        this.save(next);
      });
      return b;
    };
    const tools: Node[] = [];
    if (twoScripts) {
      const title = readings.englishLetters ? 'Show the words in their own script' : 'Show the words in English letters';
      tools.push(toggle('English letters', title, readings.englishLetters, 'Aa', { englishLetters: !readings.englishLetters }));
    }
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
        const b = h('button', { type: 'button', class: 'verglas-ly-tool', 'aria-label': label, title: label }, sign);
        b.addEventListener('click', () => this.store.setNudge(dir));
        return b;
      };
      const reset = h('button', { type: 'button', class: 'verglas-ly-tool is-value', title: 'Lyric timing. Click to reset', disabled: !nudge }, nudge ? `${nudge > 0 ? '+' : '−'}${Math.abs(nudge)} s` : 'In time');
      reset.addEventListener('click', () => this.store.setNudge('reset'));
      tools.push(h('span', { class: 'verglas-ly-nudge', role: 'group', 'aria-label': 'Lyric timing' }, move(-1, '−', 'Show the lyrics earlier'), reset, move(1, '+', 'Show the lyrics later')));
    }
    // Rebuilding the buttons would drop the keyboard's place among them.
    const focused = [...this.tools.querySelectorAll('button')].indexOf(document.activeElement as HTMLButtonElement);
    this.tools.replaceChildren(...tools);
    if (focused >= 0) this.tools.querySelectorAll('button')[focused]?.focus();
  }

  /** Bring the view to where the song is now, then sleep until the next line is due. */
  private follow(how: 'glide' | 'snap' = 'glide'): void {
    window.clearTimeout(this.timer);
    if (!this.visible || !this.phrases.length) return;
    const song = this.store.song();
    const i = phraseAt(this.phrases, song.t);
    const browse = this.browsingUntil ? this.browsingUntil - performance.now() : LOOK;
    if (browse <= 0) {
      this.browsingUntil = 0;
      this.el.classList.remove('is-browsing');
    }
    const turned = i !== this.current;
    if (turned) this.turnTo(i);
    if (turned || browse <= 0) this.settle(how);
    const moved = this.rows[i]?.sung?.follow(song);
    if (!isPlaying() && !this.browsingUntil) return;
    const next = this.phrases[i + 1];
    const due = next && song.running ? ((next.cue - song.t) / song.rate) * 1000 : LOOK;
    this.timer = window.setTimeout(() => this.follow(), Math.max(8, Math.min(due, browse > 0 ? browse : LOOK, moved ? LOOK_AGAIN : LOOK)));
  }

  /** Hand the stage to a line. */
  private turnTo(i: number): void {
    this.rows[this.current]?.sung?.rest();
    this.current = i;
    this.rows.forEach((row, k) => {
      const d = Math.max(-FAR, Math.min(FAR, k - i));
      if (d === row.d) return;
      row.d = d;
      row.el.classList.toggle('is-active', d === 0);
      row.el.classList.toggle('is-past', d < 0);
      if (d === 0) row.el.setAttribute('aria-current', 'true');
      else row.el.removeAttribute('aria-current');
      // Lines further from the sung one blur more, like a shallow depth of field.
      row.el.style.setProperty('--verglas-ly-d', String(Math.abs(d)));
    });
    this.rows[i]?.sung?.perform();
  }

  /**
   * Put the current line where the eye is. The panel itself scrolls there at once, so scrolling by hand always works;
   * gliding is each line drawn where it was and let go toward where it now is.
   */
  private settle(how: 'glide' | 'snap'): void {
    const height = this.scroller.clientHeight;
    const row = this.rows[Math.max(0, this.current)]?.el;
    if (!row || !height || !this.phrases.length || this.browsingUntil) return;
    const from = this.scroller.scrollTop;
    const to = Math.min(this.scroller.scrollHeight - height, Math.max(0, row.offsetTop + row.offsetHeight / 2 - height * EYE));
    const moves = how === 'glide' && !calm();
    if (Math.abs(to - from) < 1 && moves) return;
    const lines = [...this.rows.map((r) => r.el), this.credit];
    const seen = moves ? lines.filter((el) => el.offsetTop + el.offsetHeight > Math.min(from, to) - 80 && el.offsetTop < Math.max(from, to) + height + 80) : [];
    // A line caught in mid-glide sets off again from where it is.
    const drift = seen.map((el) => (this.glides.has(el) ? Number.parseFloat(getComputedStyle(el).translate.split(' ')[1] ?? '0') || 0 : 0));
    for (const a of this.glides.values()) a.cancel();
    this.glides.clear();
    this.scroller.scrollTop = to;
    // After a long jump the lines come in from the edge, not from wherever they were.
    const far = Math.max(-height * 0.8, Math.min(height * 0.8, to - from));
    seen.forEach((el, n) => {
      const behind = (lines.indexOf(el) - this.current) * Math.sign(far);
      const a = el.animate({ translate: [`0 ${far + drift[n]}px`, '0 0'] }, { duration: GLIDE.ms, easing: GLIDE.easing, delay: Math.max(0, Math.min(8, behind)) * LAG, fill: 'backwards' });
      this.glides.set(el, a);
      a.onfinish = () => this.glides.delete(el);
    });
  }
}
