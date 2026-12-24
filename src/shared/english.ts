import { romanize, UNREADABLE } from './romanize.ts';
import { readUrdu, type UrduWords } from './urdu.ts';

/** Reads a line in English letters, or gives null when it can't. A line already in them comes back as it is. */
export type Reader = (line: string) => string | null;

const NOT_LATIN = /(?!\p{Script=Latin})\p{L}/u;

/** True when a text is written in English letters, give or take a stray word. */
export function inEnglishLetters(text: string): boolean {
  const latin = text.match(/\p{Script=Latin}/gu)?.length ?? 0;
  const other = text.match(/(?!\p{Script=Latin})\p{L}/gu)?.length ?? 0;
  return latin > 0 && other <= latin * 0.05;
}

/** Marks scholars add to Hindi ("tū hī"), which nobody types. French and Spanish keep theirs. */
const SCHOLARLY = /[āīūṭḍṇṣṛṁṃḥĀĪŪṬḌṆṢṚ]/;

/** A reader for one song, given the Urdu words if it's an Urdu one. It remembers its lines, since choruses repeat and so do versions. */
export function reader(urdu: UrduWords | null): Reader {
  const known = new Map<string, string | null>();
  const read = (line: string): string | null => {
    if (!NOT_LATIN.test(line)) return SCHOLARLY.test(line) ? line.normalize('NFD').replace(/\p{M}/gu, '') : line;
    const half = urdu ? readUrdu(line, urdu) : line;
    if (UNREADABLE.test(half)) return null;
    const said = romanize(half) ?? half;
    return said.replace(/\p{L}/u, (c) => c.toUpperCase());
  };
  return (line) => {
    let said = known.get(line);
    if (said === undefined) known.set(line, (said = read(line)));
    return said;
  };
}

/** Letters whose spelling differs from one typist to the next, folded together, and most vowels gone: "zindagi" and "jindgee" sound alike here. */
export function sound(word: string): string {
  let bones = sounds.get(word);
  if (bones === undefined) {
    // A song has a few hundred words, in dozens of versions.
    if (sounds.size > 5000) sounds.clear();
    sounds.set(word, (bones = bonesOf(word)));
  }
  return bones;
}
const sounds = new Map<string, string>();

function bonesOf(word: string): string {
  const letters = word.toLowerCase().normalize('NFD').replace(/[^\p{L}\p{N}]/gu, '');
  if (NOT_LATIN.test(letters)) return letters;
  const bones = letters
    .replace(/chh?/g, 'c')
    .replace(/ph/g, 'f')
    .replace(/w/g, 'v')
    .replace(/[qk]h?/g, 'k')
    .replace(/gh/g, 'g')
    .replace(/z|jh/g, 'j')
    .replace(/sh/g, 's')
    .replace(/([tdb])h/g, '$1')
    .replace(/(.)\1+/g, '$1')
    .replace(/(?<=.)[aeiouy]+/g, '')
    .replace(/^[aeiouy]+/, 'a')
    .replace(/(?<=.)h/g, '')
    .replace(/(?<=.)n$/, '');
  return bones || letters;
}
