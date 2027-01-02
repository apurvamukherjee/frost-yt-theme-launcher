import { formatSpeed, type Loop } from '../shared/practice.ts';
import { altShift } from './commands.ts';
import { h } from './dom.ts';
import { followPointer, heartGlyph, playGlyph, queueGlyph, roll, runHeart, runPress, runSkip, screenGlyph, skipGlyph, volumeGlyph, wordsGlyph } from './glyphs.ts';
import { SeekBar } from './seek-bar.ts';
import { Fader } from './volume.ts';

export type DeckKey = 'play' | 'prev' | 'next' | 'like' | 'section' | 'speed' | 'mute' | 'lyrics' | 'queue' | 'screen';

/** The Listening Room's controls: what's playing, the transport, the tools and the song itself as a line to hold. */
export class Deck {
  readonly el: HTMLElement;
  readonly seek: SeekBar;
  readonly volume: Fader;
  private readonly title = h('h2', { class: 'verglas-deck-title' });
  private readonly sub = h('p', { class: 'verglas-deck-sub' });
  private readonly speedFace = h('span', { class: 'verglas-roll' }, h('span', {}, '1×'));
  private readonly keys: Record<DeckKey, HTMLButtonElement>;
  private speed = 1;

  constructor(
    private readonly run: Record<DeckKey, () => void>,
    wordsAt: (seconds: number) => string,
  ) {
    const key = (name: DeckKey, label: string, cls: string, ...face: Node[]) => {
      const b = h('button', { class: `verglas-key ${cls}`, type: 'button', 'aria-label': label, title: label }, ...face);
      b.addEventListener('click', () => this.press(name));
      return b;
    };
    this.keys = {
      like: key('like', 'Like', 'is-tool is-like', heartGlyph()),
      prev: key('prev', 'Previous (←)', 'is-skip', skipGlyph(true)),
      play: key('play', 'Play (Space)', 'is-play', playGlyph()),
      next: key('next', 'Next (→)', 'is-skip', skipGlyph()),
      section: key('section', 'Repeat a section', 'is-tool is-section', h('b', {}, 'A'), h('span', { class: 'verglas-ab' }, h('i')), h('b', {}, 'B')),
      speed: key('speed', 'Speed', 'is-tool is-speed', this.speedFace),
      mute: key('mute', 'Mute (M)', 'is-tool', volumeGlyph()),
      lyrics: key('lyrics', 'Lyrics (L)', 'is-tool', wordsGlyph()),
      queue: key('queue', 'Up next (Q)', 'is-tool', queueGlyph()),
      screen: key('screen', 'Full screen (F)', 'is-tool', screenGlyph()),
    };
    const k = this.keys;
    for (const name of ['like', 'section', 'lyrics', 'queue'] as const) k[name].setAttribute('aria-pressed', 'false');
    this.seek = new SeekBar(wordsAt);
    this.volume = new Fader(k.mute);
    this.el = h(
      'footer',
      { class: 'verglas-room-dock' },
      h(
        'div',
        { class: 'verglas-deck' },
        h('div', { class: 'verglas-deck-now' }, h('div', { class: 'verglas-deck-words' }, this.title, this.sub), k.like),
        h('div', { class: 'verglas-deck-keys', role: 'group', 'aria-label': 'Playback' }, k.prev, k.play, k.next),
        h('div', { class: 'verglas-deck-tools', role: 'group', 'aria-label': 'Tools' }, k.section, k.speed, this.volume.el, k.lyrics, k.queue, k.screen),
        this.seek.el,
      ),
    );
    followPointer(this.el);
    new ResizeObserver(() => this.measure()).observe(this.title);
  }

  /** A button pressed, by the pointer or by its key. */
  press(name: DeckKey, byKey = false): void {
    const b = this.keys[name];
    runPress(b, byKey);
    if (name === 'prev' || name === 'next') runSkip(b);
    this.run[name]();
  }

  /** `dir` says which way the queue moved, so the words come in from that side. */
  setTrack(title: string, sub: string, dir: 1 | -1): void {
    roll(this.title, title, dir, 'x');
    roll(this.sub, sub, dir, 'x');
    this.measure();
  }

  setPlaying(on: boolean): void {
    const b = this.keys.play;
    b.classList.toggle('is-on', on);
    b.title = on ? 'Pause (Space)' : 'Play (Space)';
    b.setAttribute('aria-label', on ? 'Pause' : 'Play');
  }

  /** Null when the song can't be liked. */
  setLiked(liked: boolean | null): void {
    const b = this.keys.like;
    b.disabled = liked === null;
    if (b.getAttribute('aria-pressed') === String(!!liked)) return;
    b.setAttribute('aria-pressed', String(!!liked));
    b.title = liked ? 'Remove like' : 'Like';
    b.setAttribute('aria-label', 'Like');
    // Only when a person did it: a new song brings its own like with it.
    if (performance.now() - this.likedAt < 1500) runHeart(b, !!liked);
  }
  private likedAt = -Infinity;
  expectLike(): void {
    this.likedAt = performance.now();
  }

  setSection(loop: Loop): void {
    const { a, b } = loop;
    const btn = this.keys.section;
    btn.setAttribute('aria-pressed', String(a !== null));
    btn.classList.toggle('is-waiting', a !== null && b === null);
    btn.title = `${a === null ? 'Repeat a section: press at its start' : b === null ? 'Now press at its end' : 'Stop repeating'} (${altShift('R')})`;
    btn.setAttribute('aria-label', btn.title);
    this.seek.setSection(loop);
  }

  setSpeed(speed: number): void {
    const label = formatSpeed(speed);
    roll(this.speedFace, label, speed >= this.speed ? 1 : -1);
    this.speed = speed;
    this.keys.speed.title = `Speed: ${label}. Click to change`;
    this.keys.speed.setAttribute('aria-label', this.keys.speed.title);
    this.keys.speed.classList.toggle('is-on', speed !== 1);
  }

  setPressed(name: 'lyrics' | 'queue', on: boolean): void {
    this.keys[name].setAttribute('aria-pressed', String(on));
  }

  setOffered(name: 'lyrics', on: boolean): void {
    this.keys[name].hidden = !on;
  }

  setScreen(full: boolean): void {
    const b = this.keys.screen;
    b.classList.toggle('is-on', full);
    b.title = full ? 'Leave full screen (F)' : 'Full screen (F)';
    b.setAttribute('aria-label', b.title);
  }

  /** A title too long for its place glides along to show the rest. */
  private measure(): void {
    const words = this.title.lastElementChild as HTMLElement | null;
    const over = words ? words.scrollWidth - this.title.clientWidth : 0;
    this.title.classList.toggle('is-long', over > 4);
    this.title.style.setProperty('--over', `${-over}px`);
    this.title.style.setProperty('--glide', `${6 + over / 22}s`);
  }
}
