import { lineEnd, withBreaks, type LyricLine } from './lyrics.ts';

/**
 * What each line of a song does and when, worked out before anything is drawn.
 *
 * Every line is sung word by word. Where the lyrics time each word, those are the times. Where they only say when a line
 * starts, its words share out the time it probably takes. Against 29 songs that do time their words, half of the
 * words come out within about a third of a second, and as often early as late.
 */

/** One word on screen. All times are seconds after its line takes over. */
export interface Unit {
  /** With the space after it, when there is one. */
  text: string;
  /** When it starts to light. */
  at: number;
  /** How long it takes. */
  len: number;
  /** For words with several times of their own: by each moment, the share of the word that has been sung. */
  steps?: { at: number; share: number }[];
  /** 0 for most words, up to 1 for one that's held for a long time. */
  hold: number;
  /** Inside brackets, where lyrics put the backing vocals. */
  aside: boolean;
}

export interface Phrase {
  /** The line's own time in the song. */
  time: number;
  /** When it takes over on screen, in song seconds. */
  cue: number;
  /** Seconds until the next line takes over; Infinity for the last. */
  length: number;
  /** When the singing stops, if the lyrics say, in song seconds. */
  end: number | null;
  /** Empty for a break. */
  text: string;
  units: Unit[];
}

/** A line takes over this much early, so the eye lands on it as it's sung rather than after. */
export const LEAD = 0.2;
/** A word lights this much early, for the same reason; more would look ahead of the voice. */
const WORD_LEAD = 0.05;
/** A word that takes this long, and longer than its letters need, is being held. */
const HOLD = 0.75;
const LETTER = 0.14;

export function score(source: readonly LyricLine[]): Phrase[] {
  const lines = withBreaks(source);
  const cues: number[] = [];
  lines.forEach((l, i) => {
    const before = i ? lineEnd(lines[i - 1]) : null;
    // Don't talk over the end of the last line when we know it's still being sung.
    const early = Math.max(l.time - LEAD, Math.min(l.time, before ?? -Infinity));
    cues.push(Math.max(0, cues.at(-1) ?? 0, early));
  });
  const pace = paceOf(lines);
  return lines.map((l, i) => {
    const cue = cues[i];
    const length = i + 1 < lines.length ? cues[i + 1] - cue : Infinity;
    const units = (l.words && timedUnits(l, cue, cue + length)) ?? sharedUnits(l.text, Math.max(0, l.time - WORD_LEAD - cue), length, pace);
    return { time: l.time, cue, length, end: lineEnd(l), text: l.text, units };
  });
}

/** Index of the phrase on screen at `t` song seconds, or -1 before the first. */
export function phraseAt(phrases: readonly Phrase[], t: number): number {
  let lo = 0;
  let hi = phrases.length - 1;
  let found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (phrases[mid].cue <= t) {
      found = mid;
      lo = mid + 1;
    } else hi = mid - 1;
  }
  return found;
}

/** Words as they're drawn, each with the space after it: by the spaces, or by the dictionary for scripts that have none. */
function split(text: string): string[] {
  if (mixed(text)) return [text];
  const bySpace = text.match(/\S+\s*/g) ?? [];
  if (!bySpace.some((w) => w.length > 3 && UNSPACED.test(w)) || typeof Intl.Segmenter !== 'function') return bySpace;
  const cut = new Intl.Segmenter(undefined, { granularity: 'word' });
  return bySpace.flatMap((w) => {
    if (!UNSPACED.test(w)) return [w];
    const out: string[] = [];
    // Punctuation stays with the word before it, or it could start a line by itself.
    for (const s of cut.segment(w)) if (s.isWordLike || !out.length) out.push(s.segment);
    else out[out.length - 1] += s.segment;
    return out;
  });
}
/** Han, kana and Thai run their words together. */
const UNSPACED = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}]/u;
/** Written in both directions, where a row of separate boxes would end up in the wrong order. */
const mixed = (text: string): boolean => /[\p{Script=Hebrew}\p{Script=Arabic}\p{Script=Syriac}\p{Script=Thaana}]/u.test(text) && /\p{Script=Latin}/u.test(text);

/** Nobody sings more slowly than this for a whole song, in seconds a letter: past it, the rest is a wait between the lines. */
const SLOWEST = 0.13;
/** A character that's a whole syllable takes as long as this many letters. */
const SYLLABLE = 2.5;
const SYLLABLES = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/gu;

/** How long each word takes next to the others, in letters. One more for the start of it, and the last one rings on. */
function weights(words: readonly string[]): number[] {
  const count = (w: string, what: RegExp) => w.match(what)?.length ?? 0;
  return words.map((w, i) => (Math.max(1, count(w, /[\p{L}\p{N}]/gu) + (SYLLABLE - 1) * count(w, SYLLABLES)) + 1) * (i < words.length - 1 ? 1 : 1.5));
}
const sum = (n: readonly number[]): number => n.reduce((a, b) => a + b, 0);

/** Seconds a letter takes in this song, going by its quickest lines: the others have a wait after them, and nobody says how long. */
function paceOf(lines: readonly LyricLine[]): number {
  const each = lines.slice(0, -1).flatMap((l, i) => (l.text && lines[i + 1].time > l.time ? [(lines[i + 1].time - l.time) / sum(weights(split(l.text)))] : []));
  return Math.min(SLOWEST, each.sort((a, b) => a - b)[Math.floor(each.length * 0.15)] ?? SLOWEST);
}

/** The words of a line that only has a start, `from` seconds in: light runs through them at the song's pace, and is done before the next line. */
function sharedUnits(text: string, from: number, length: number, pace: number): Unit[] {
  const words = split(text);
  const each = weights(words);
  const one = Math.min(pace, Math.max(0.05, (length - from) * 0.95) / sum(each));
  let at = from;
  return asides(words).map(({ text: w, aside }, i) => {
    const unit = { text: w, at, len: each[i] * one, hold: 0, aside };
    at += unit.len;
    return unit;
  });
}

/** The words of a line that times each one. Null when it can't be split safely. */
function timedUnits(l: LyricLine, cue: number, until: number): Unit[] | null {
  const parts = l.words!;
  if (mixed(l.text)) return null;
  const rel = (t: number) => Math.max(0, t - cue - WORD_LEAD);
  interface Part {
    text: string;
    start: number;
    end: number;
  }
  const words: Part[][] = [];
  let open: Part[] | null = null;
  parts.forEach((w, i) => {
    const next = parts[i + 1]?.start;
    // Without an end of its own, a word lasts until the next, and the last one for as long as it takes to say.
    const natural = w.start + clamp([...w.text.trim()].length * 0.09, 0.3, 1.2);
    const end = Math.max(w.start + 0.06, w.end ?? next ?? Math.min(natural, Math.max(until, w.start + 0.3)));
    // LRC tags can leave the space at the front of the next word rather than the end of this one.
    if (/^\s/.test(w.text)) open = null;
    const pieces = split(w.text.trimStart());
    const letters = pieces.reduce((n, p) => n + p.trim().length, 0);
    let at = w.start;
    for (const p of pieces) {
      // Several words under one time share it out by their letters.
      const to = at + ((end - w.start) * p.trim().length) / letters;
      if (!open) words.push((open = []));
      open.push({ text: p, start: at, end: to });
      at = to;
      // A line can break after a space, and after any word in a script that has none.
      if (/\s$/.test(p) || UNSPACED.test(p)) open = null;
    }
  });
  if (!words.length) return null;
  // The space before a word is drawn after the one before it, whichever of them carried it.
  let from = 0;
  const texts = words.map((w) => {
    const said = w.map((p) => p.text).join('').trimEnd();
    const here = l.text.indexOf(said, from);
    if (here < 0) return `${said} `;
    from = here + said.length;
    return l.text[from] === ' ' ? `${said} ` : said;
  });
  return asides(texts).map(({ text, aside }, i) => {
    const w = words[i];
    const at = rel(w[0].start);
    const len = Math.max(0.06, rel(w.at(-1)!.end) - at);
    const total = text.trimEnd().length;
    const steps: { at: number; share: number }[] = [];
    let done = 0;
    if (w.length > 1) {
      // One part can start before the last has ended, and light only goes forward.
      const later = (t: number) => Math.max(rel(t), steps.at(-1)?.at ?? 0);
      w.forEach((p, k) => {
        steps.push({ at: later(p.start), share: done / total });
        done += p.text.trim().length;
        steps.push({ at: later(Math.min(p.end, w[k + 1]?.start ?? Infinity)), share: done / total });
      });
    }
    return { text, at, len, ...(steps.length ? { steps } : {}), hold: holdOf(len, total), aside };
  });
}

function holdOf(len: number, letters: number): number {
  const over = len - Math.max(HOLD, letters * LETTER);
  return over < 0 || letters > 14 ? 0 : clamp(over / 1.6 + 0.25, 0, 1);
}

/** Marks the words inside round brackets. */
function asides(words: string[]): { text: string; aside: boolean }[] {
  let inside = false;
  return words.map((text) => {
    if (/^[^)]*[(（]/.test(text)) inside = true;
    const aside = inside;
    if (/[)）][^(]*$/.test(text)) inside = false;
    return { text, aside };
  });
}

const clamp = (n: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, n));
