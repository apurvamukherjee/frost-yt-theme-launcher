import { reader } from './english.ts';
import { searchesFor, type LrclibRecord, type Lyrics, type LyricsQuery } from './lyrics.ts';
import { isUrdu, type UrduWords } from './urdu.ts';
import { chooseLyrics, type Found } from './versions.ts';

export interface Sources {
  /** One LRCLIB search, given up after `patience` milliseconds. */
  search(params: Record<string, string>, patience: number): Promise<LrclibRecord[]>;
  /** The Urdu word list, asked for only when a song needs it. */
  urdu(): Promise<UrduWords>;
}

/** Most songs are settled by the first search, so the others wait for it, and then go a few at a time to save the listener the wait. */
const AT_ONCE = 3;
/** With lyrics in time already in hand, nobody should wait long for better ones. */
const PATIENCE = { withLyrics: 3000, without: 8000 };

/**
 * A song's lyrics, by one search after another until one brings them in time and in English letters.
 * `keep` is false when a search failed, so the next time may go better.
 */
export async function findLyrics(q: LyricsQuery, sources: Sources): Promise<{ lyrics: Lyrics; keep: boolean }> {
  const records = new Map<number, LrclibRecord>();
  let found: Found = { lyrics: { kind: 'none' }, settled: false };
  let read = reader(null);
  let urdu = false;
  const [first, ...others] = searchesFor(q);
  for (let round = [first]; round.length; round = others.splice(0, AT_ONCE)) {
    const before = records.size;
    const patience = found.lyrics.kind === 'synced' ? PATIENCE.withLyrics : PATIENCE.without;
    const answers = await Promise.allSettled(round.map((params) => sources.search(params, patience)));
    for (const a of answers) if (a.status === 'fulfilled') for (const r of a.value) records.set(r.id, r);
    if (records.size > before) {
      const all = [...records.values()];
      // An Arabic song can have an Urdu translation among its versions, so most have to be Urdu.
      const inArabicScript = all.map((r) => r.syncedLyrics ?? r.plainLyrics ?? '').filter((t) => /\p{Script=Arabic}/u.test(t));
      if (!urdu && inArabicScript.filter(isUrdu).length > inArabicScript.length / 2) {
        urdu = true;
        read = reader(await sources.urdu());
      }
      found = chooseLyrics(all, q, read);
    }
    if (found.settled) break;
    const failed = answers.find((a) => a.status === 'rejected');
    if (failed) {
      if (found.lyrics.kind === 'none') throw failed.reason;
      console.warn('Verglas: stopped looking for better lyrics', failed.reason);
      return { lyrics: found.lyrics, keep: false };
    }
  }
  return { lyrics: found.lyrics, keep: true };
}
