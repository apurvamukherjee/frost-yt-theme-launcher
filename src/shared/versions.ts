import { inEnglishLetters, sound, type Reader } from './english.ts';
import { artistsOf, DURATION_TOLERANCE, parseLrc, primaryArtist, sameArtist, type LrclibRecord, type LyricLine, type Lyrics, type LyricsQuery, type Word } from './lyrics.ts';
import { parseLyricsfile } from './lyricsfile.ts';

/**
 * LRCLIB holds many versions of a song, each typed in by someone: in Hindi script, in English letters, timed by the
 * line or the word, now and then translated or for another recording. This chooses between them, and puts the best
 * together: the times of one with the words of another.
 */

export interface Found {
  lyrics: Lyrics;
  /** In time and in English letters as people type them, so there's nothing better to look for. */
  settled: boolean;
}

/** One word of a version, and the line it's in. */
interface Token {
  text: string;
  sound: string;
  line: number;
}

interface Version {
  /** Seconds between its length and the song's. */
  gap: number;
  near: boolean;
  /** By this song's artists, or from its album. Another's are only good for spelling words that turn out to be the same. */
  ours: boolean;
  /** Lines without a time have NaN for one. */
  lines: LyricLine[];
  timed: 'words' | 'lines' | null;
  latin: boolean;
  tokens: Token[];
}

/** Share of words two versions must have in common to be the same lyrics. In real songs, spellings of one lyric score above 0.7 and translations below 0.5. */
const SAME = 0.6;
/** Words compared to tell. More only costs time. */
const SAMPLE = 240;

export function chooseLyrics(records: readonly LrclibRecord[], q: LyricsQuery, read: Reader): Found {
  const versions = records.flatMap((r) => open(r, q, read)).sort((a, b) => a.gap - b.gap);
  const own = songsOwn(versions, q, read);
  const timed = whole(own.filter((v) => v.ours && v.near && v.timed));
  if (timed.length) {
    let best = bestTimed(timed);
    let { lines, typed } = inEnglish(best, own, read);
    // Times for every word are nice to have; words someone typed come first, unless lines are missing.
    const typedToo = typed ? [] : timed.filter((v) => v.latin && v.tokens.length > best.tokens.length * 0.85);
    if (typedToo.length) {
      best = bestTimed(typedToo);
      ({ lines, typed } = inEnglish(best, own, read));
    }
    const native = best.latin ? nativeOf(best, timed) : lines === best.lines ? null : best.lines;
    return { lyrics: { kind: 'synced', lines, ...(native ? { native } : {}) }, settled: typed };
  }
  const plain = own.filter((v) => v.ours);
  const words = plain.find((v) => v.latin) ?? plain[0];
  if (words) {
    const native = words.lines.map((l) => l.text).join('\n');
    const text = readAll(words.lines, read)
      .map((l) => l.text)
      .join('\n');
    return { lyrics: { kind: 'plain', text, ...(text === native ? {} : { native }) }, settled: false };
  }
  const silent = records.some((r) => r.instrumental && gapOf(r, q) <= DURATION_TOLERANCE);
  return { lyrics: { kind: silent ? 'instrumental' : 'none' }, settled: false };
}

const gapOf = (r: LrclibRecord, q: LyricsQuery): number => (q.duration && r.duration ? Math.abs(r.duration - q.duration) : 0);

/* ---- Reading a record ---- */

function open(r: LrclibRecord, q: LyricsQuery, read: Reader): Version[] {
  const gap = gapOf(r, q);
  const near = gap <= DURATION_TOLERANCE;
  // Untimed words are safe to show at another length (a video with an intro, say), but only by the same artist.
  const ours = near ? credited(r, q) : sameArtist(primaryArtist(r.artistName), primaryArtist(q.artist));
  const byWord = r.lyricsfile ? soundWords(parseLyricsfile(r.lyricsfile) ?? []) : [];
  const lrc = r.syncedLyrics ? soundWords(parseLrc(r.syncedLyrics)) : [];
  const timed = [byWord, lrc].find((ls) => ls.some((l) => l.words)) ?? [lrc, byWord].find((ls) => ls.some((l) => l.text));
  const lines = timed ?? (r.plainLyrics ?? '').split(/\r?\n/).map((text) => ({ time: NaN, text: text.trim() }));
  const text = lines.map((l) => l.text).join('\n');
  if (!/\p{L}/u.test(text)) return [];
  const tokens = lines.flatMap((l, line) => wordsOf(read(l.text) ?? l.text).map((w) => ({ text: w, sound: sound(w), line })));
  return [{ gap, near, ours, lines, timed: timed ? (lines.some((l) => 'words' in l && l.words) ? 'words' : 'lines') : null, latin: inEnglishLetters(text), tokens }];
}

const bare = (s: string): string => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');

/** Searches by title alone turn up songs that only share it, so one of the artists has to be named somewhere, or the album be the same. */
function credited(r: LrclibRecord, q: LyricsQuery): boolean {
  const names = artistsOf(q.artist).map(bare).filter(Boolean);
  const written = bare(`${r.artistName} ${r.trackName} ${r.albumName}`);
  const album = bare(q.album);
  return !names.length || names.some((n) => (n.length > 2 ? written.includes(n) : bare(r.artistName) === n)) || (album.length > 3 && bare(r.albumName).includes(album));
}

/** The words of a line. A dash or a note standing by itself goes with the word before it. */
function wordsOf(text: string): string[] {
  const out: string[] = [];
  let loose = '';
  for (const w of text.split(/\s+/)) {
    if (/[\p{L}\p{N}]/u.test(w)) {
      out.push(loose + w);
      loose = '';
    } else if (out.length && w) out[out.length - 1] += ` ${w}`;
    else if (w) loose += `${w} `;
  }
  return out;
}

/** Drops the word times of any line where they don't make sense, leaving the line itself. */
function soundWords(lines: LyricLine[]): LyricLine[] {
  return lines.map((l, i) => {
    if (!l.words) return l;
    const until = lines.slice(i + 1).find((n) => n.time > l.time)?.time ?? Infinity;
    let last = l.time - 0.5;
    const sane = l.words.every((w) => {
      const ok = w.start >= last && w.start < until + 2 && (w.end === undefined || w.end >= w.start);
      last = w.start;
      return ok;
    });
    if (sane && l.words.length) return l;
    const { words: _, ...rest } = l;
    return rest;
  });
}

/* ---- Which words are the song's own ---- */

/**
 * The versions that carry the words actually sung. Translations and other songs that share the title don't match them,
 * so the versions fall into groups, and the group most people typed in is the song.
 */
function songsOwn(versions: readonly Version[], q: LyricsQuery, read: Reader): Version[] {
  const groups: Version[][] = [];
  for (const v of versions) {
    const home = groups.find((g) => alike(g[0], v) >= SAME);
    if (home) home.push(v);
    else groups.push([v]);
  }
  const title = (read(q.title) ?? q.title).split(/\s+/).map(sound).filter(Boolean);
  const weigh = (g: Version[]): number[] => {
    const ours = g.filter((v) => v.ours);
    const named = title.filter((w) => g[0].tokens.some((t) => t.sound === w)).length / (title.length || 1);
    return [
      // A song tends to sing its title, and a translation of it doesn't.
      ours.filter((v) => v.near && v.timed).length * (1 + 2 * named),
      ours.length * (1 + 2 * named),
      // One of each: people translate songs into English far more often than out of it.
      isEnglish(g[0]) ? 0 : 1,
    ];
  };
  const ranked = groups.filter((g) => g.some((v) => v.ours)).map((g) => ({ g, w: weigh(g) })).sort((a, b) => a.w.map((n, i) => b.w[i] - n).find(Boolean) ?? 0);
  if (!ranked.length) return [];
  const best = ranked[0].g;
  // Japanese and the like can't be compared by sound. A version of it in English letters that isn't English is the same words.
  const unread = best.some((v) => v.lines.some((l) => read(l.text) === null));
  // Nor is every script read as well as Hindi: in Tamil the same words can sound a little further apart.
  const spelled = best[0].latin ? null : ranked.find(({ g }) => g[0].latin && g[0].near && g[0].timed && !isEnglish(g[0]) && (unread || alike(best[0], g[0]) >= 0.5));
  if (spelled) return unread ? spelled.g : [...best, ...spelled.g];
  return best;
}

/** The share of the shorter version's words that the other has too, in the same order. */
function alike(a: Version, b: Version): number {
  const [short, long] = a.tokens.length < b.tokens.length ? [a.tokens, b.tokens] : [b.tokens, a.tokens];
  // One with a translation between its lines needs reading further to find the same words.
  const [x, y] = [short.slice(0, SAMPLE), long.slice(0, long.length > short.length * 1.5 ? SAMPLE * 3 : SAMPLE)];
  let above = new Uint16Array(y.length + 1);
  for (const { sound } of x) {
    const row = new Uint16Array(y.length + 1);
    for (let j = 1; j <= y.length; j++) row[j] = sound === y[j - 1].sound ? above[j - 1] + 1 : Math.max(above[j], row[j - 1]);
    above = row;
  }
  return x.length ? above[y.length] / x.length : 0;
}

const ENGLISH = /^(?:the|and|you|my|of|that|your|i'm|it's|with|what|when|don't|for|this|was|are|have|will|just|love|like|know|we're|can't)$/i;
const englishShare = (v: Version): number => v.tokens.filter((t) => ENGLISH.test(t.text.replace(/[^\p{L}']/gu, ''))).length / v.tokens.length;
/** True for lyrics in English itself, rather than another language in its letters. */
const isEnglish = (v: Version): boolean => englishShare(v) > 0.15;

/* ---- Which one to follow ---- */

/** The versions that have all of the song and nothing else. */
function whole(versions: readonly Version[]): Version[] {
  // Some have an English translation after every line, which shows when another has the same song without.
  const pure = versions.filter((v) => !versions.some((o) => translates(v, o)));
  const size = pure.map((v) => v.tokens.length).sort((a, b) => a - b)[pure.length >> 1];
  // One with far more words than the rest has something else in it; one with far fewer stops halfway.
  return pure.filter((v) => v.tokens.length < size * 1.5 && v.tokens.length > size * 0.7);
}

/** The version to take the times from: for this recording, then by the word, then already in English letters, then closest in length. */
function bestTimed(whole: readonly Version[]): Version {
  const [closest] = whole;
  const worth = (v: Version) => (v.timed === 'words' ? 2 : 0) + (v.latin ? 1 : 0);
  // Comparing times is slow, so only a version that would win on them is asked.
  return whole.reduce((a, b) => (worth(b) > worth(a) && (b.gap <= closest.gap + 0.5 || sameTiming(closest, b)) ? b : a));
}

/** True when most of the lines `v` shares with `o` have another one after them, in English. */
function translates(v: Version, o: Version): boolean {
  if (v.tokens.length < o.tokens.length * 1.8 || englishShare(v) < englishShare(o) + 0.1) return false;
  const shared = new Map<number, number>();
  for (const t of v.tokens) shared.set(t.line, 0);
  for (const j of pair(o.tokens, v.tokens)) if (j >= 0) shared.set(v.tokens[j].line, shared.get(v.tokens[j].line)! + 1);
  const sung = [...shared].map(([line, n]) => n >= v.tokens.filter((t) => t.line === line).length * 0.5);
  return sung.filter((s, i) => s && sung[i + 1] === false).length > sung.filter(Boolean).length * 0.6;
}

/** True when two versions put the same words at the same moments, give or take. */
function sameTiming(a: Version, b: Version): boolean {
  const starts = (v: Version) => v.tokens.map((t, i) => (i && v.tokens[i - 1].line === t.line ? null : v.lines[t.line].time));
  const [x, y] = [starts(a), starts(b)];
  const off = pair(a.tokens, b.tokens)
    .flatMap((j, i) => (j >= 0 && x[i] !== null && y[j] !== null ? [Math.abs(x[i]! - y[j]!)] : []))
    .sort((m, n) => m - n);
  return off.length >= 3 && off[off.length >> 1] <= 0.6;
}

/* ---- Its words, in English letters ---- */

/** The lines of `best` in English letters. `typed` when a person spelled them, rather than Verglas. */
function inEnglish(best: Version, own: readonly Version[], read: Reader): { lines: LyricLine[]; typed: boolean } {
  if (best.latin) return { lines: readAll(best.lines, read), typed: true };
  const spelled = readAll(best.lines, read);
  // One of about the same length is likely to be the same words; and versions with times are the more carefully typed ones.
  const alikeInSize = (v: Version) => Math.abs(v.tokens.length / best.tokens.length - 1) < 0.25;
  const worth = (v: Version) => (alikeInSize(v) ? 2 : 0) + (v.timed ? 1 : 0);
  const others = own.filter((v) => v.latin).sort((a, b) => worth(b) - worth(a));
  let most = { lines: spelled, share: 0.4 };
  for (const v of others.slice(0, 4)) {
    const reworded = reword(best, spelled, v);
    if (reworded.share >= 0.7) return { lines: reworded.lines, typed: true };
    if (reworded.share > most.share) most = reworded;
  }
  return { lines: most.lines, typed: false };
}

/** The lines of a version in English letters in its own script, from the best version written in that. */
function nativeOf(best: Version, timed: readonly Version[]): LyricLine[] | null {
  const other = timed.find((v) => !v.latin);
  if (!other) return null;
  const { lines, share } = reword(best, best.lines, { ...other, tokens: ownTokens(other) });
  return share >= 0.8 ? lines : null;
}

/** A version's words as they were typed, still known by their sound. Lines whose reading has another number of words are left out. */
function ownTokens(v: Version): Token[] {
  const byLine = new Map<number, Token[]>();
  for (const t of v.tokens) byLine.set(t.line, [...(byLine.get(t.line) ?? []), t]);
  return [...byLine].flatMap(([line, said]) => {
    const typed = wordsOf(v.lines[line].text);
    return typed.length === said.length ? said.map((t, i) => ({ ...t, text: typed[i] })) : [];
  });
}

/** Every line read in English letters. Left as they are when more than a few can't be: half-read lyrics are worse than none. */
function readAll(lines: readonly LyricLine[], read: Reader): LyricLine[] {
  const said = lines.map((l) => read(l.text));
  const lost = said.filter((s) => s === null).length;
  if (said.every((s, i) => s === lines[i].text)) return lines as LyricLine[];
  if (lost > (lines.filter((l) => l.text).length - lost) * 0.15) return lines as LyricLine[];
  return lines.map((l, i) => (said[i] === null ? l : respell(l, wordsOf(said[i]!))));
}

/**
 * `best`'s lines with the words of `other`, matched up by sound through the whole song. A word `other` lacks keeps
 * `fallback`'s spelling, and so does a line that's mostly different. `share` is how many lines found their words.
 */
function reword(best: Version, fallback: readonly LyricLine[], other: Version): { lines: LyricLine[]; share: number } {
  const match = pair(best.tokens, other.tokens);
  const rows = new Map<number, number[]>();
  best.tokens.forEach((t, i) => rows.set(t.line, [...(rows.get(t.line) ?? []), i]));
  const heard = new Map<string, string[]>();
  const found = new Map<number, string[]>();
  /** The last of the other's words that a line above has taken. */
  let above = -1;
  for (const [line, at] of rows) {
    const hits = at.map((i) => match[i]).filter((j) => j >= 0);
    const floor = above;
    above = hits.at(-1) ?? above;
    if (hits.length < at.length * 0.6) continue;
    // Words the two split differently, like "jabtak" and "jab tak", lie between the matched ones, or at the ends of the other's line.
    const beside = (j: number, hit: number) => other.tokens[j]?.line === other.tokens[hit].line;
    const below = match.slice(at.at(-1)! + 1).find((j) => j >= 0) ?? Infinity;
    let next = hits[0];
    let to = above;
    if (match[at[0]] < 0) while (next - 1 > floor && beside(next - 1, hits[0])) next--;
    if (match[at.at(-1)!] < 0) while (to + 1 < below && beside(to + 1, above)) to++;
    // The other may have a translation in the middle, on a line that shares nothing with this one.
    const theirs = new Set(hits.map((j) => other.tokens[j].line));
    const between = (from: number, until: number) => Array.from({ length: Math.max(0, until - from) }, (_, k) => from + k).filter((j) => theirs.has(other.tokens[j].line));
    const said: string[] = [];
    for (const i of at) {
      if (match[i] < 0) {
        const limit = match.slice(i + 1, at.at(-1)! + 1).find((j) => j >= 0) ?? to + 1;
        const waiting = at.filter((k) => k >= i && k < (at.find((m) => m > i && match[m] >= 0) ?? Infinity)).length;
        const loose = between(next, limit);
        const mine = loose.slice(0, Math.ceil(loose.length / waiting));
        said.push(mine.length ? mine.map((j) => other.tokens[j].text).join(' ') : best.tokens[i].text);
        next = mine.length ? mine.at(-1)! + 1 : next;
      } else {
        const extra = said.length ? between(next, match[i]).map((j) => other.tokens[j].text) : [];
        if (extra.length) said[said.length - 1] += ` ${extra.join(' ')}`;
        said.push(other.tokens[match[i]].text);
        next = match[i] + 1;
      }
    }
    found.set(line, said);
    heard.set(at.map((i) => best.tokens[i].sound).join(' '), said);
  }
  let worded = 0;
  let done = 0;
  const lines = best.lines.map((l, i) => {
    const at = rows.get(i);
    if (!at) return fallback[i];
    worded++;
    // A chorus written out only once still has its words the next time round.
    const said = found.get(i) ?? heard.get(at.map((k) => best.tokens[k].sound).join(' '));
    if (!said) return fallback[i];
    done++;
    return respell(l, said);
  });
  return { lines, share: worded ? done / worded : 0 };
}

/** A line with its words spelled anew. Each new word takes the time of the one in its place; when the counts differ, only the line keeps its time. */
function respell(l: LyricLine, said: readonly string[]): LyricLine {
  const { words, ...line } = l;
  const text = said.join(' ');
  if (!words) return { ...line, text };
  const groups = groupWords(words);
  if (groups.length !== said.length) {
    const end = words.at(-1)!.end ?? l.end;
    return { ...line, text, ...(end === undefined ? {} : { end }) };
  }
  return { ...line, text, words: groups.flatMap((parts, i) => share(said[i], parts, i < groups.length - 1)) };
}

/** Timed pieces gathered into whole words: a piece without a space after it belongs with the next. Ones with nothing to say aren't words. */
function groupWords(words: readonly Word[]): Word[][] {
  const out: Word[][] = [];
  let open = false;
  for (const w of words) {
    if (/^\s/.test(w.text)) open = false;
    if (!/[\p{L}\p{N}]/u.test(w.text)) {
      if (/\s$/.test(w.text)) open = false;
      continue;
    }
    if (open) out.at(-1)!.push(w);
    else out.push([w]);
    open = !/\s$/.test(w.text);
  }
  return out;
}

/** One word laid over the times of the pieces it replaces, by how much of the word each piece was. */
function share(text: string, parts: readonly Word[], more: boolean): Word[] {
  const letters = [...text];
  const total = parts.reduce((n, p) => n + p.text.trim().length, 0);
  let before = 0;
  let from = 0;
  const out: Word[] = [];
  for (const p of parts) {
    before += p.text.trim().length;
    const to = Math.round((letters.length * before) / total);
    if (to > from) out.push({ text: letters.slice(from, to).join(''), start: p.start, ...(p.end === undefined ? {} : { end: p.end }) });
    else if (out.length && p.end !== undefined) out[out.length - 1].end = p.end;
    from = to;
  }
  if (more) out[out.length - 1].text += ' ';
  return out;
}

/* ---- Matching words by sound ---- */

/** For each word of `a`, the word of `b` it goes with, or -1: the longest run through both in the same order. */
function pair(a: readonly Token[], b: readonly Token[]): number[] {
  const wide = b.length + 1;
  const score = new Uint16Array((a.length + 1) * wide);
  // Songs repeat themselves, so each two sounds are only compared once.
  const names = [...new Set([...a, ...b].map((t) => t.sound))];
  const number = new Map(names.map((s, i) => [s, i]));
  const [p, q] = [a, b].map((side) => side.map((t) => number.get(t.sound)!));
  const worth = new Uint8Array(names.length ** 2);
  const same = (i: number, j: number): number => {
    const at = p[i] * names.length + q[j];
    worth[at] ||= p[i] === q[j] ? 3 : oneOff(names[p[i]], names[q[j]]) ? 2 : 1;
    return worth[at] > 1 ? worth[at] : 0;
  };
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--) {
      const s = same(i, j);
      score[i * wide + j] = Math.max(score[(i + 1) * wide + j], score[i * wide + j + 1], s ? s + score[(i + 1) * wide + j + 1] : 0);
    }
  const out = a.map(() => -1);
  for (let i = 0, j = 0; i < a.length && j < b.length; ) {
    const s = same(i, j);
    if (s && score[i * wide + j] === s + score[(i + 1) * wide + j + 1]) out[i++] = j++;
    else if (score[(i + 1) * wide + j] >= score[i * wide + j + 1]) i++;
    else j++;
  }
  return out;
}

/** Sounds of three letters or more that differ by one. */
function oneOff(x: string, y: string): boolean {
  const [s, l] = x.length < y.length ? [x, y] : [y, x];
  if (s.length < 2 || l.length < 3 || l.length - s.length > 1) return false;
  let i = 0;
  while (i < s.length && s[i] === l[i]) i++;
  return s.slice(l.length === s.length ? i + 1 : i) === l.slice(i + 1);
}
