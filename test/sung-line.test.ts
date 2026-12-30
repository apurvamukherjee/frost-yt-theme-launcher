import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeEach, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { score, type Phrase } from '../src/shared/phrase.ts';

/*
 * A stand-in for the page that keeps every animation it's given. The checks then ask how far the light has got through a
 * word, how much it glows and how large it is, at any moment of its line.
 */
let motion = true;
/** False while the place a line is in is hidden: it has no size, and the browser drops what's asked of a word's glow. */
let shown = true;
let direction = 'ltr';
let resized: (() => void)[] = [];

interface Move {
  frames: Keyframe[];
  at: number;
  ms: number;
  pseudo?: string;
  currentTime?: number;
  pause(): void;
  cancel(): void;
}

class El {
  children: El[] = [];
  text = '';
  moves: Move[] = [];
  private names = new Set<string>();
  readonly classList = {
    add: (c: string) => void this.names.add(c),
    remove: (c: string) => void this.names.delete(c),
    toggle: (c: string, on: boolean) => void (on ? this.names.add(c) : this.names.delete(c)),
    contains: (c: string) => (c === 'verglas-motion' ? motion : this.names.has(c)),
  };
  setAttribute(k: string, v: string): void {
    if (k === 'class') this.names = new Set(v.split(' '));
  }
  append(...kids: (El | string)[]): void {
    for (const k of kids) {
      if (typeof k === 'string') this.text += k;
      else this.children.push(k);
    }
  }
  readonly ownerDocument = { defaultView: { ResizeObserver: class { observe() {} disconnect() {} constructor(fn: () => void) { resized.push(fn); } } } };
  get offsetWidth(): number {
    return shown ? 300 : 0;
  }
  get offsetHeight(): number {
    return shown ? 40 : 0;
  }
  get firstElementChild(): El {
    return this.children[0];
  }
  animate(frames: Keyframe[] | PropertyIndexedKeyframes, how: { delay?: number; duration: number; pseudoElement?: string }) {
    const list = Array.isArray(frames) ? frames : Object.entries(frames).flatMap(([k, v]) => (v as string[]).map((x, i, all) => ({ offset: i / (all.length - 1), [k]: x }))).sort((a, b) => a.offset - b.offset);
    // As strict as a browser: no going back, and an animation that doesn't say where it ends goes back to how things were.
    const offsets = list.map((f, i) => (f.offset as number | undefined) ?? i / (list.length - 1));
    if (offsets.some((o, i) => i && o < offsets[i - 1])) throw new TypeError('Offsets must be monotonically non-decreasing.');
    assert.deepEqual([offsets[0], offsets.at(-1)], [0, 1], `${this.text}: from ${offsets[0]} to ${offsets.at(-1)}`);
    const move: Move = { frames: list, at: (how.delay ?? 0) / 1000, ms: how.duration, pseudo: how.pseudoElement, pause() {}, cancel: () => void (this.moves = this.moves.filter((m) => m !== move)) };
    if (shown || !how.pseudoElement) this.moves.push(move);
    return move;
  }
}

const numbers = (v: unknown): number[] => (String(v).match(/-?[\d.]+/g) ?? []).map(Number);

/** The numbers in a property `t` seconds into the line, or in `rest` when nothing animates it. */
function read(el: El, prop: string, t: number, rest: string, pseudo?: string): number[] {
  const m = el.moves.filter((x) => x.pseudo === pseudo && x.frames.some((f) => prop in f)).at(-1);
  if (!m) return numbers(rest);
  const along = Math.min(1, Math.max(0, ((t - m.at) * 1000) / m.ms));
  const all = m.frames.filter((f) => prop in f).map((f, i, { length }) => ({ at: (f.offset as number | undefined) ?? i / (length - 1), v: numbers(f[prop]) }));
  const after = all.findIndex((f) => f.at > along);
  if (after < 0) return all.at(-1)!.v;
  const [a, b] = [all[Math.max(0, after - 1)], all[after]];
  return a.v.map((v, i) => v + (b.v[i] - v) * (b.at > a.at ? (along - a.at) / (b.at - a.at) : 0));
}

const zoom = (el: El, t: number) => read(el, 'scale', t, '1')[0];
const glow = (el: El, t: number) => read(el, 'opacity', t, '0', '::after')[0];

/** What motion.css gives a word while it's sung: the room around it, and how soft the edge of its light is. */
const css = readFileSync(new URL('../src/content/motion.css', import.meta.url), 'utf8');
const rule = (selector: string) => css.slice(css.indexOf(`${selector} {`)).split('}')[0];
const em = (selector: string, prop: string) => Number(new RegExp(`${prop}: ([\\d.]+)em`).exec(rule(selector))![1]);
const WORD = '.verglas-sung.is-singing .verglas-w';
const ROOM = em(WORD, 'padding');

/**
 * How far the edge of the light, from its last fully lit point to its first dark one, is through a word of `width` em. The strip it's
 * painted on is twice as wide as the word plus the edge itself, with the edge in the middle.
 */
function light(el: El, t: number, width: number, pseudo?: string): [number, number] {
  const edge = em(pseudo ? `${WORD}::after` : WORD, '--edge');
  const [percent, shift] = read(el, 'maskPosition', t, '100% + 0em', pseudo);
  const box = width + 2 * ROOM;
  const middle = -(box + edge) * (percent / 100) + shift + box + edge / 2;
  return [middle - edge / 2 - ROOM, middle + edge / 2 - ROOM];
}

const page = { documentElement: new El(), createElement: () => new El() };
const styles = (el: El, pseudo?: string) => ({ direction, scale: String(zoom(el, now)), opacity: String(pseudo ? glow(el, now) : 1) });
let now = 0;
Object.assign(globalThis, { document: page, window: { matchMedia: () => ({ matches: false }) }, getComputedStyle: styles });

const { outputFiles } = await build({ entryPoints: [fileURLToPath(new URL('../src/content/sung-line.ts', import.meta.url))], bundle: true, format: 'esm', write: false });
const { SungLine } = (await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`)) as typeof import('../src/content/sung-line.ts');

function perform(phrase: Phrase, arriving = false) {
  const sung = new SungLine(phrase, arriving);
  sung.perform();
  const line = sung.el as unknown as El;
  return { sung, line, words: line.children };
}

/** Six words, half a second each but the third, which is held for two. */
const WORDS: [string, number, number][] = [['Slowly', 1, 1.5], ['the', 1.5, 2], ['morning', 2, 4], ['comes', 4, 4.5], ['around', 4.5, 5], ['again', 5, 5.5]];
const timed = () => score([{ time: 1, text: WORDS.map((w) => w[0]).join(' '), words: WORDS.map(([text, start, end], i) => ({ text: i < 5 ? `${text} ` : text, start, end })) }, { time: 9, text: 'Next' }])[0];
/** Where the lyrics only say when it starts. */
const untimed = () => score([{ time: 1, text: 'Slowly the morning comes' }, { time: 6, text: 'Next' }])[0];
const MOMENTS = Array.from({ length: 200 }, (_, i) => i / 20);
const near = (a: number, b: number, what: string) => assert.ok(Math.abs(a - b) < 0.01, `${what}: ${a} is not ${b}`);

beforeEach(() => {
  motion = shown = true;
  direction = 'ltr';
  now = 0;
  resized = [];
});

test('light and glow run through a word from its first letter to its last, for exactly as long as it is sung', () => {
  for (const phrase of [timed(), untimed()]) {
    const { words } = perform(phrase);
    phrase.units.forEach((u, i) => {
      for (const width of [0.3, 2, 6])
        for (const layer of [undefined, '::after']) {
          near(light(words[i], u.at, width, layer)[1], 0, `${u.text} is dark until its turn`);
          near(light(words[i], u.at + u.len, width, layer)[0], width, `${u.text} is lit to its end`);
          const half = light(words[i], u.at + u.len / 2, width, layer);
          near((half[0] + half[1]) / 2, width / 2, `${u.text} is half lit half way`);
        }
    });
  }
});

test('a word with several times of its own is lit at the speed of each', () => {
  const [p] = score([{ time: 1, text: 'hello', words: [{ text: 'hel', start: 1, end: 1.4 }, { text: 'lo', start: 2, end: 3 }] }]);
  const { words } = perform(p);
  const reached = (t: number) => (light(words[0], t + 0.15, 5)[0] + light(words[0], t + 0.15, 5)[1]) / 2;
  near(reached(0.4), reached(1), 'it waits between the two');
  assert.ok(reached(0.2) - reached(0) > 2 * (reached(1.7) - reached(1.5)));
});

test('once sung, a word stays lit, wherever its times happen to fall', () => {
  // Times like these can't be added up and divided again without a crumb missing.
  for (let i = 0; i < 200; i++) perform(score([{ time: 1.1 + i * 0.37, text: 'paper boats on the water' }, { time: 4.3 + i * 0.41, text: 'Next' }]).find((p) => p.units.length)!);
});

test('a syllable that starts before the last has ended is no trouble', () => {
  const [p] = score([{ time: 1, text: 'hello', words: [{ text: 'hel', start: 1, end: 1.6 }, { text: 'l', start: 1.4, end: 2 }, { text: 'o', start: 1.3, end: 1.5 }] }]);
  perform(p);
});

test('a line written right to left is lit from the right', () => {
  direction = 'rtl';
  const { line, words } = perform(untimed());
  assert.ok(line.classList.contains('is-rtl'));
  // On a strip that's turned around, what was measured from the left is now measured from the right.
  const [from, to] = [0, 1].map((share) => read(words[0], 'maskPosition', untimed().units[0].at + share * untimed().units[0].len, '').slice(0, 2));
  assert.deepEqual([from, to], [[0, -ROOM], [100, ROOM]]);
});

test('the glow comes with the voice and leaves slowly', () => {
  for (const phrase of [timed(), untimed()]) {
    const { words } = perform(phrase);
    phrase.units.forEach((u, i) => {
      near(glow(words[i], u.at), 0, `${u.text} before its turn`);
      near(glow(words[i], u.at + Math.max(u.len, 0.4)), 1, `${u.text} once it's sung`);
      const left = glow(words[i], u.at + Math.max(u.len, 0.4) + 0.7);
      assert.ok(left > 0.3 && left < 0.7, `${u.text} still glows at ${left}`);
      near(glow(words[i], u.at + u.len + 3), 0, `${u.text} long after`);
    });
  }
});

test('only the word being sung swells: a little, where it stands, and more when it is held', () => {
  for (const phrase of [timed(), untimed()])
    for (const arriving of [false, true]) {
      const { line, words } = perform(phrase, arriving);
      const most = words.map((w) => Math.max(...MOMENTS.map((t) => zoom(w, t))));
      assert.ok(most.every((m) => m > 1.015 && m < 1.05), `${most}`);
      if (phrase.text.endsWith('again')) assert.ok(most[2] > most[0] + 0.005, `held ${most[2]}, quick ${most[0]}`);
      phrase.units.forEach((u, i) => {
        assert.equal(zoom(words[i], u.at), 1);
        assert.equal(zoom(words[i], u.at + u.len + 3), 1);
        // Slow enough to be seen as growing, not as a jump: a five-hundredth of its size in a frame at most.
        MOMENTS.reduce((a, t) => (assert.ok(Math.abs(zoom(words[i], t) - a) / 3 < 0.002, `${u.text} jumps`), zoom(words[i], t)), 1);
        assert.ok(!words[i].moves.some((m) => m.frames.some((f) => 'translate' in f || 'transform' in f)), `${u.text} moves about`);
        assert.deepEqual(words[i].children, [], `${u.text} is in pieces`);
      });
      assert.ok(!line.moves.some((m) => m.frames.some((f) => 'scale' in f)), 'the line changes size');
    }
});

test('a line set up out of sight gets its glow once it shows, where the song is by then', () => {
  shown = false;
  const { sung, words } = perform(timed());
  sung.follow({ t: 2.3, at: 0, rate: 1, running: false });
  shown = true;
  resized.forEach((tell) => tell());
  near(glow(words[0], 0.65), 1, 'the first word glows');
  assert.ok(words.every((w) => w.moves.length === 4 && w.moves.every((m) => m.currentTime === (2.3 - sung.phrase.cue) * 1000)));
});

test('a line that has left the page, or is hidden, is left alone until it shows again', () => {
  const { words } = perform(timed());
  const before = words.map((w) => w.moves);
  const same = () => words.every((w, i) => w.moves.every((m, k) => m === before[i][k]));
  shown = false;
  resized.forEach((tell) => tell());
  assert.ok(same());
  // The browser forgets the glow of a word that isn't there, so it has to be told again, even at the size it had.
  shown = true;
  resized.forEach((tell) => tell());
  assert.ok(!same());
});

test('when its turn is over, what still glows eases out and the rest is left alone', () => {
  const { sung, words } = perform(timed());
  now = 3.4;
  const glowing = words.map((w) => glow(w, now) > 0);
  assert.deepEqual(glowing, [false, false, true, true, false, false]);
  sung.rest();
  assert.deepEqual(words.map((w) => w.moves.length), glowing.map((g) => (g ? 2 : 0)));
});

test('with less motion, words only light up', () => {
  motion = false;
  for (const phrase of [timed(), untimed()]) {
    const { line, words } = perform(phrase);
    assert.ok(MOMENTS.every((t) => [line, ...words].every((el) => zoom(el, t) === 1)));
    assert.ok(words.every((w) => w.moves.length === 1 && w.moves[0].frames.every((f) => 'maskPosition' in f)));
  }
});
