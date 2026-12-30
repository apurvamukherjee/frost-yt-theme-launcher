import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findLyrics, type Sources } from '../src/shared/lookup.ts';
import type { LrclibRecord, LyricsQuery } from '../src/shared/lyrics.ts';

const song: LyricsQuery = { title: 'Chai', artist: 'Composer, Singer', album: 'Film', duration: 200 };
const rec = (id: number, syncedLyrics: string | null, o: Partial<LrclibRecord> = {}): LrclibRecord => ({ id, trackName: 'Chai', artistName: 'Composer', albumName: 'Film', duration: 200, instrumental: false, plainLyrics: null, syncedLyrics, lyricsfile: null, ...o });
const HINDI = '[00:01.00] मेरी चाय ठंडी है\n[00:05.00] कल हम पहाड़ देखेंगे';
const HINGLISH = '[00:01.00] Meri chai thandi hai\n[00:05.00] Kal hum pahad dekhenge';

function sources(answers: (LrclibRecord[] | Error)[]): Sources & { asked: number; urduAsked: number } {
  return {
    asked: 0,
    urduAsked: 0,
    async search() {
      const a = answers[this.asked++] ?? [];
      if (a instanceof Error) throw a;
      return a;
    },
    async urdu() {
      this.urduAsked++;
      return new Map([['چائے', 'chai'], ['گرم', 'garam'], ['ہے', 'hai']]);
    },
  };
}
const first = (l: Awaited<ReturnType<typeof findLyrics>>) => (l.lyrics.kind === 'synced' ? l.lyrics.lines[0].text : l.lyrics.kind);

test('it stops at the first lyrics in English letters', async () => {
  const s = sources([[rec(1, HINGLISH)]]);
  assert.equal(first(await findLyrics(song, s)), 'Meri chai thandi hai');
  assert.equal(s.asked, 1);
});

test('Hindi script and instrumentals do not end the search', async () => {
  const s = sources([[rec(1, null, { instrumental: true })], [rec(2, HINDI)], [rec(2, HINDI), rec(3, HINGLISH)]]);
  const got = await findLyrics(song, s);
  assert.deepEqual([first(got), got.keep], ['Meri chai thandi hai', true]);
});

test('with nothing better to be found, the Hindi is spelled by Verglas and kept', async () => {
  const s = sources([[], [rec(2, HINDI)]]);
  const got = await findLyrics(song, s);
  assert.deepEqual([first(got), got.keep], ['Meri chai thandi hai', true]);
  assert.ok(s.asked >= 5, 'after every search was tried');
});

test('a failure late on gives what there is without keeping it, and an early one is passed on', async () => {
  const got = await findLyrics(song, sources([[rec(1, HINDI)], new Error('down')]));
  assert.deepEqual([first(got), got.keep], ['Meri chai thandi hai', false]);
  await assert.rejects(findLyrics(song, sources([new Error('down')])));
});

test('with lyrics in hand, the other searches get less time', async () => {
  const given: number[] = [];
  const answers = [[rec(1, HINDI)]];
  await findLyrics(song, { search: async (_, patience) => (given.push(patience), answers.shift() ?? []), urdu: async () => new Map() });
  assert.ok(given[1] < given[0]);
});

test('after the first, the searches go three at a time', async () => {
  let open = 0;
  let most = 0;
  const waits: number[] = [];
  const s: Sources = {
    async search() {
      waits.push(open);
      most = Math.max(most, ++open);
      await new Promise((r) => setTimeout(r, 5));
      open--;
      return [];
    },
    urdu: async () => new Map(),
  };
  assert.equal((await findLyrics(song, s)).lyrics.kind, 'none');
  assert.equal(most, 3);
  assert.deepEqual(waits.slice(0, 4), [0, 0, 1, 2], 'and the first goes alone');
});

test('the Urdu list is only read for a song that needs it', async () => {
  const urdu = sources([[rec(1, '[00:01.00] چائے گرم ہے')]]);
  assert.equal(first(await findLyrics(song, urdu)), 'Chai garam hai');
  assert.ok(urdu.urduAsked > 0);
  // Its second line has none of the letters that only Urdu has.
  const whole = await findLyrics(song, sources([[rec(1, '[00:01.00] چائے گرم ہے\n[00:05.00] گرم گرم')]]));
  assert.ok(whole.lyrics.kind === 'synced' && whole.lyrics.lines[1].text === 'Garam garam');
  const arabic = sources([[rec(1, '[00:01.00] الشاي ساخن'), rec(2, '[00:01.00] چائے گرم ہے')]]);
  await findLyrics(song, arabic);
  assert.equal(arabic.urduAsked, 0, 'an Arabic song with an Urdu translation is still Arabic');
  const english = sources([[rec(1, HINGLISH)]]);
  await findLyrics(song, english);
  assert.equal(english.urduAsked, 0);
});
