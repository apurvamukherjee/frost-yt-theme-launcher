import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  cleanTitle,
  lineEnd,
  nudged,
  parseLrc,
  parseLyrics,
  parseNudges,
  parseQuery,
  parseRecords,
  pickLyrics,
  primaryArtist,
  sameTiming,
  totalFromTimeInfo,
  withBreaks,
  withNudge,
  type LrclibRecord,
} from '../src/shared/lyrics.ts';

test('parseLrc reads stamps, fractions, repeats, offsets and word tags', () => {
  const lines = parseLrc(
    ['[ar:Queen]', '[00:01.33] Is this the real life?', '[00:07.5]Caught in a <00:08.10>landslide', '[01:00.250][00:20.00] Chorus', '[00:30.00]', '[00:31.00]', 'no stamp'].join('\n'),
  );
  assert.deepEqual(lines, [
    { time: 1.33, text: 'Is this the real life?' },
    { time: 7.5, text: 'Caught in a landslide', words: [{ text: 'Caught in a ', start: 7.5, end: 8.1 }, { text: 'landslide', start: 8.1 }] },
    { time: 20, text: 'Chorus' },
    { time: 30, text: '' },
    { time: 60.25, text: 'Chorus' },
  ]);
  const shifted = parseLrc('[offset:+500]\n[00:02.00]a\n[00:00.10]b');
  assert.deepEqual(shifted, [
    { time: 0, text: 'b' },
    { time: 1.5, text: 'a' },
  ]);
});

test('parseLrc drops leading breaks', () => {
  assert.deepEqual(parseLrc('[00:00.00]\n[00:03.00]Hello'), [{ time: 3, text: 'Hello' }]);
});

test('parseLrc keeps a time for every word when the song has them', () => {
  assert.deepEqual(parseLrc('[00:01.00]<00:01.00>One <00:01.50>two<00:02.00> three <00:03.00>'), [
    { time: 1, text: 'One two three', end: 3, words: [{ text: 'One ', start: 1, end: 1.5 }, { text: 'two', start: 1.5, end: 2 }, { text: ' three ', start: 2, end: 3 }] },
  ]);
  const [a, b] = parseLrc('[offset:500]\n[00:02.00][00:09.00]<00:02.00>Twice <00:02.50>over');
  assert.deepEqual([a, b], [{ time: 1.5, text: 'Twice over' }, { time: 8.5, text: 'Twice over' }], 'one set of word times cannot serve two places');
});

test('cleanTitle strips music-video noise but keeps meaningful brackets', () => {
  assert.equal(cleanTitle('Queen - Bohemian Rhapsody (Official Video Remastered)', 'Queen'), 'Bohemian Rhapsody');
  assert.equal(cleanTitle('Blinding Lights [4K] (Lyrics)', 'The Weeknd'), 'Blinding Lights');
  assert.equal(cleanTitle('Halo (Live)', 'Beyoncé'), 'Halo (Live)');
  assert.equal(cleanTitle('Anti-Hero', 'Taylor Swift'), 'Anti-Hero');
  assert.equal(cleanTitle('Love - Hate', 'Someone Else'), 'Love - Hate');
  assert.equal(cleanTitle('Queen – Bohemian Rhapsody (Official Video Remastered)', 'Queen Official'), 'Bohemian Rhapsody');
  assert.equal(cleanTitle('Princess - Live', 'Prince'), 'Princess - Live');
  assert.equal(cleanTitle("Drake's Song - Remix", 'Drake'), "Drake's Song - Remix");
});

test('primaryArtist takes the first credited artist', () => {
  assert.equal(primaryArtist('Calvin Harris, Dua Lipa'), 'Calvin Harris');
  assert.equal(primaryArtist('Simon & Garfunkel'), 'Simon');
  assert.equal(primaryArtist('Drake feat. Rihanna'), 'Drake');
  assert.equal(primaryArtist('Xavier'), 'Xavier');
});

const rec = (o: Partial<LrclibRecord>): LrclibRecord => ({
  trackName: 'Song',
  artistName: 'Artist',
  duration: 200,
  instrumental: false,
  plainLyrics: null,
  syncedLyrics: null,
  lyricsfile: null,
  ...o,
});

test('pickLyrics prefers synced lyrics whose length matches', () => {
  const far = rec({ duration: 260, syncedLyrics: '[00:01.00]wrong' });
  const near = rec({ duration: 201.5, syncedLyrics: '[00:01.00]right' });
  const got = pickLyrics([far, near], 200, 'Artist');
  assert.deepEqual(got, { kind: 'synced', lines: [{ time: 1, text: 'right' }] });
});

test('pickLyrics falls back to plain words when no timing fits', () => {
  const got = pickLyrics([rec({ duration: 260, syncedLyrics: '[00:01.00]x', plainLyrics: 'x' })], 200, 'Artist');
  assert.deepEqual(got, { kind: 'plain', text: 'x' });
});

test('pickLyrics ignores plain words from another artist at another length', () => {
  const other = rec({ artistName: 'Michael Bublé', duration: 260, plainLyrics: 'wrong song' });
  assert.deepEqual(pickLyrics([other], 200, 'Artist'), { kind: 'none' });
  assert.deepEqual(pickLyrics([rec({ artistName: 'Artist & Friend', duration: 260, plainLyrics: 'ok' })], 200, 'Artist'), { kind: 'plain', text: 'ok' });
});

test('pickLyrics reports instrumentals and misses', () => {
  assert.deepEqual(pickLyrics([rec({ instrumental: true })], 200, 'Artist'), { kind: 'instrumental' });
  assert.deepEqual(pickLyrics([], 200, 'Artist'), { kind: 'none' });
  // Unknown duration accepts any length.
  assert.equal(pickLyrics([rec({ duration: 999, syncedLyrics: '[00:01.00]a' })], 0, 'Artist').kind, 'synced');
});

test('parseRecords drops junk and keeps known fields', () => {
  assert.deepEqual(parseRecords({ not: 'an array' }), []);
  const [r] = parseRecords([null, 3, { trackName: 'T', duration: 'x', syncedLyrics: '  ', plainLyrics: 'p', instrumental: 'yes' }]);
  assert.deepEqual(r, { trackName: 'T', artistName: '', duration: 0, instrumental: false, plainLyrics: 'p', syncedLyrics: null, lyricsfile: null });
});

test('parseQuery validates messages', () => {
  assert.equal(parseQuery(null), null);
  assert.equal(parseQuery({ title: '  ' }), null);
  assert.deepEqual(parseQuery({ title: ' Song ', artist: 'A', duration: -4 }), { title: 'Song', artist: 'A', album: '', duration: 0 });
});

test('parseLyrics validates messages', () => {
  assert.deepEqual(parseLyrics(undefined), { kind: 'error' });
  assert.deepEqual(parseLyrics({ kind: 'synced', lines: [{ time: 1, text: 'a' }, { time: 'x' }] }), { kind: 'synced', lines: [{ time: 1, text: 'a' }] });
  assert.deepEqual(parseLyrics({ kind: 'plain', text: 3 }), { kind: 'error' });
  assert.deepEqual(parseLyrics({ kind: 'none' }), { kind: 'none' });
});

test('totalFromTimeInfo reads the player bar readout', () => {
  assert.equal(totalFromTimeInfo('1:23 / 3:45'), 225);
  assert.equal(totalFromTimeInfo('0:00 / 1:02:03'), 3723);
  assert.equal(totalFromTimeInfo('Live'), 0);
});

test('withBreaks shows a long wait before the first line as a break', () => {
  const lines = parseLrc('[00:12.00]a\n[00:15.00]b');
  assert.deepEqual(withBreaks(lines)[0], { time: 0, text: '' });
  assert.equal(withBreaks(lines).length, 3);
  assert.equal(withBreaks(parseLrc('[00:02.00]a')).length, 1);
  assert.deepEqual(withBreaks([]), []);
  assert.equal(lineEnd(lines[0]), null);
});

const byWord = (shift: number, words = ['one', 'two', 'three', 'four']) =>
  `version: '1.0'\nlines:\n${words.map((w, i) => `- text: ${w}\n  start_ms: ${(i * 3 + 1 + shift) * 1000}\n  words:\n  - text: ${w}\n    start_ms: ${(i * 3 + 1 + shift) * 1000}\n`).join('')}`;
const byLine = '[00:01.00]one\n[00:04.00]two\n[00:07.00]three\n[00:10.00]four';

test('pickLyrics takes word times when they are for the same recording', () => {
  const words = (rs: LrclibRecord[]) => {
    const got = pickLyrics(rs, 200, 'Artist');
    return got.kind === 'synced' && got.lines.some((l) => l.words);
  };
  assert.equal(words([rec({ syncedLyrics: byLine, lyricsfile: byWord(0) })]), true);
  assert.equal(words([rec({ syncedLyrics: byLine }), rec({ duration: 202, lyricsfile: byWord(0.2) })]), true, 'another length, but the same moments');
  assert.equal(words([rec({ syncedLyrics: byLine }), rec({ duration: 202, lyricsfile: byWord(4) })]), false, 'another recording');
  assert.equal(words([rec({ duration: 230, lyricsfile: byWord(0) })]), false, 'another length altogether');
  assert.equal(words([rec({ syncedLyrics: byLine, lyricsfile: 'version: nonsense' })]), false);
});

test('word times that make no sense are dropped, and the lines kept', () => {
  const bad = byWord(0).replace('    start_ms: 4000', '    start_ms: 90000');
  const got = pickLyrics([rec({ lyricsfile: bad })], 200, 'Artist');
  assert.ok(got.kind === 'synced');
  assert.deepEqual(got.lines.map((l) => !!l.words), [true, false, true, true]);
});

test('sameTiming compares the words two versions share', () => {
  const a = parseLrc(byLine);
  assert.equal(sameTiming(a, parseLrc('[00:01.30]One\n[00:04.20]Two!\n[00:05.00]extra\n[00:07.10]three')), true);
  assert.equal(sameTiming(a, parseLrc('[00:05.00]one\n[00:08.00]two\n[00:11.00]three')), false);
  assert.equal(sameTiming(a, parseLrc('[00:01.00]other\n[00:04.00]words')), false);
});

test('word times survive the trip from the worker', () => {
  const lines = [{ time: 1, text: 'a b', end: 3, words: [{ text: 'a ', start: 1, end: 2 }, { text: 'b', start: 2 }] }];
  assert.deepEqual(parseLyrics({ kind: 'synced', lines }), { kind: 'synced', lines });
  assert.deepEqual(parseLyrics({ kind: 'synced', lines: [{ ...lines[0], words: [{ text: 3 }] }] }), { kind: 'synced', lines: [{ time: 1, text: 'a b', end: 3 }] });
});

test('timing nudges step, stop and are remembered per song', () => {
  assert.equal(nudged(0, 1), 0.25);
  assert.equal(nudged(15, 1), 15);
  assert.deepEqual(withNudge({ a: 1 }, 'b', -0.5), { a: 1, b: -0.5 });
  assert.deepEqual(withNudge({ a: 1 }, 'a', 0), {}, 'back at zero there is nothing to keep');
  assert.deepEqual(parseNudges({ a: 1, b: 'x', c: 99, d: 0 }), { a: 1 });
  const many = Object.fromEntries(Array.from({ length: 400 }, (_, i) => [`s${i}`, 1]));
  assert.equal('s0' in withNudge(many, 'new', 1), false);
});
