import { lineEnd, withBreaks, type LyricLine } from './lyrics.ts';

/**
 * What each line of a song does and when, worked out before anything is drawn.
 *
 * A line whose words have times of their own is followed word by word. One with only a start gets all its movement
 * from that start: its words arrive together in a quick wave, well before anyone could have sung them, so nothing on
 * screen ever claims to know which word is being sung.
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
  /** Its words have real times. */
  timed: boolean;
  /** 0 to 1: how much the whole line swells while it's held. Always 0 for timed lines, whose words do it instead. */
  swell: number;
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
  return lines.map((l, i) => {
    const cue = cues[i];
    const length = i + 1 < lines.length ? cues[i + 1] - cue : Infinity;
    const base = { time: l.time, cue, length, end: lineEnd(l), text: l.text };
    if (!l.text) return { ...base, units: [], timed: false, swell: 0 };
    const timed = l.words ? timedUnits(l, cue, cue + length) : null;
    return timed ? { ...base, units: timed, timed: true, swell: 0 } : { ...base, units: wave(l.text, length), timed: false, swell: swellOf(l.text, length) };
  });
}

/** The same moment with other words: the line in Latin letters, or a translation. */
export function reworded(p: Phrase, text: string): Phrase {
  if (!p.text || text === p.text) return p;
  const said = split(text);
  // Word for word the same number: the times still fit. Otherwise there's no telling which word is which.
  if (p.timed && said.length === p.units.length) return { ...p, text, units: p.units.map((u, i) => ({ ...u, text: said[i], steps: undefined })) };
  return { ...p, text, units: wave(text, p.length), timed: false, swell: swellOf(text, p.length) };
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
/** Written right to left, where a row of separate boxes could end up in the wrong order. */
const RTL = /[\p{Script=Hebrew}\p{Script=Arabic}\p{Script=Syriac}\p{Script=Thaana}]/u;

/** The words of a line that only has a start: a wave of them from that start, done early and never late. */
function wave(text: string, length: number): Unit[] {
  const words = RTL.test(text) ? [text] : split(text);
  const span = Number.isFinite(length) ? length : 4;
  // A quick line snaps in and a slow one opens up.
  const len = clamp(span * 0.26, 0.24, 0.85);
  const gap = words.length > 1 ? clamp((Math.min(span * 0.5, 1.5) - len) / (words.length - 1), 0, 0.075) : 0;
  return asides(words).map(({ text: w, aside }, i) => ({ text: w, at: i * gap, len, hold: 0, aside }));
}

/** A line with a lot of time for few letters is being held. */
function swellOf(text: string, length: number): number {
  if (!Number.isFinite(length)) return 0;
  return clamp((Math.min(length, 8) / Math.max(5, [...text].length) - 0.14) / 0.3, 0, 1);
}

/** The words of a line that times each one. Null when it can't be split safely. */
function timedUnits(l: LyricLine, cue: number, until: number): Unit[] | null {
  const parts = l.words!;
  if (RTL.test(l.text)) return null;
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
      for (const p of w) {
        steps.push({ at: rel(p.start), share: done / total });
        done += p.text.trim().length;
        steps.push({ at: rel(p.end), share: done / total });
      }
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
