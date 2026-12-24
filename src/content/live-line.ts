import { phraseAt, reworded, type Phrase } from '../shared/phrase.ts';
import { LOOK, LOOK_AGAIN, onSong } from './clock.ts';
import { h } from './dom.ts';
import type { LyricsStore } from './lyrics.ts';
import { calm, SungLine } from './sung-line.ts';
import { isPlaying } from './track.ts';

/** Seconds a line stays up in a small space when nothing says it's over. */
const STALE = 12;
/** And once it's known to be over. */
const OVER = 1.2;

/** One sung line at a time, for small places: above the dock, under the covers, in the mini player. */
export class LiveLine {
  readonly el = h('div', { class: 'frost-live' });
  private on = true;
  private line: SungLine | null = null;
  private source: Phrase | null = null;
  private timer = 0;

  constructor(
    private readonly store: LyricsStore,
    /** Called when the words change: the ones now showing and the ones after them, both '' when there are none. */
    private readonly changed: (now: string, next: string) => void = () => {},
  ) {
    onSong(() => this.follow());
    store.subscribe(() => this.follow(true));
  }

  setOn(on: boolean): void {
    if (on === this.on) return;
    this.on = on;
    this.follow();
  }

  /** `anew` when the words themselves may have changed, not just the moment. */
  private follow(anew = false): void {
    window.clearTimeout(this.timer);
    const { state } = this.store;
    const phrases = this.on && state.kind === 'synced' ? state.phrases : [];
    const song = this.store.song();
    const i = phraseAt(phrases, song.t);
    const now = i >= 0 && !this.done(phrases[i], song.t) ? phrases[i] : null;
    if (now !== this.source || anew) this.show(now, now && this.wording(now, i), i + 1 < phrases.length ? this.wording(phrases[i + 1], i + 1).text : '');
    const moved = this.line?.follow(song);
    if (!phrases.length || !isPlaying()) return;
    const next = phrases[i + 1];
    const due = next && song.running ? ((next.cue - song.t) / song.rate) * 1000 : LOOK;
    this.timer = window.setTimeout(() => this.follow(), Math.max(8, Math.min(due, moved ? LOOK_AGAIN : LOOK)));
  }

  private wording(p: Phrase, i: number): Phrase {
    const latin = this.store.readings.romanize ? this.store.roman?.[i] : null;
    return latin ? reworded(p, latin) : p;
  }

  private done(p: Phrase, t: number): boolean {
    return !p.text || t > (p.end !== null ? p.end + OVER : p.cue + STALE);
  }

  private show(source: Phrase | null, phrase: Phrase | null, next: string): void {
    this.source = source;
    if (phrase && this.line?.phrase.text === phrase.text && this.line.phrase.cue === phrase.cue) return;
    if (!phrase && !this.line) return this.changed('', next);
    this.leave(this.line?.el ?? null);
    this.line = phrase && new SungLine(phrase, true);
    if (this.line) {
      this.el.append(this.line.el);
      this.line.perform();
    }
    this.el.classList.toggle('is-empty', !this.line);
    this.changed(phrase?.text ?? '', next);
  }

  /** The last line floats up and away while the new one arrives under it. */
  private leave(old: HTMLElement | null): void {
    if (!old) return;
    if (calm() || !old.offsetWidth) return old.remove();
    // Out of the flow at the size it had, so the new line alone decides the size of the place. A pixel over, or rounding could wrap it anew.
    const [w, high] = [old.offsetWidth + 1, old.offsetHeight];
    Object.assign(old.style, { position: 'absolute', width: `${w}px`, left: `calc(50% - ${w / 2}px)`, top: `calc(50% - ${high / 2}px)` });
    old.setAttribute('aria-hidden', 'true');
    const a = old.animate({ opacity: [1, 0], translate: ['0 0', '0 -0.6em'], filter: ['blur(0)', 'blur(3px)'] }, { duration: 260, easing: 'cubic-bezier(0.4, 0, 1, 1)', fill: 'forwards' });
    a.onfinish = () => old.remove();
  }
}
