import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  cleanTitle,
  lineAt,
  parseLrc,
  parseLyrics,
  parseQuery,
  parseRecords,
  pickLyrics,
  primaryArtist,
  totalFromTimeInfo,
  type LrclibRecord,
} from '../src/shared/lyrics.ts';

test('parseLrc reads stamps, fractions, repeats, offsets and word tags', () => {
  const lines = parseLrc(
    ['[ar:Queen]', '[00:01.33] Is this the real life?', '[00:07.5]Caught in a <00:08.10>landslide', '[01:00.250][00:20.00] Chorus', '[00:30.00]', '[00:31.00]', 'no stamp'].join('\n'),
  );
  assert.deepEqual(lines, [
    { time: 1.33, text: 'Is this the real life?' },
    { time: 7.5, text: 'Caught in a landslide' },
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

test('lineAt finds the line being sung', () => {
  const lines = parseLrc('[00:01.00]a\n[00:05.00]b\n[00:09.00]c');
  assert.equal(lineAt(lines, 0.5), -1);
  assert.equal(lineAt(lines, 1), 0);
  assert.equal(lineAt(lines, 6), 1);
  assert.equal(lineAt(lines, 99), 2);
  assert.equal(lineAt([], 3), -1);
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
  assert.deepEqual(r, { trackName: 'T', artistName: '', duration: 0, instrumental: false, plainLyrics: 'p', syncedLyrics: null });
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
