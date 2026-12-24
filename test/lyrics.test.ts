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
  primaryArtist,
  searchesFor,
  totalFromTimeInfo,
  withBreaks,
  withNudge,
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

test('parseRecords drops junk and keeps known fields', () => {
  assert.deepEqual(parseRecords({ not: 'an array' }), []);
  const [r] = parseRecords([null, 3, { id: 7, trackName: 'T', duration: 'x', syncedLyrics: '  ', plainLyrics: 'p', instrumental: 'yes' }]);
  assert.deepEqual(r, { id: 7, trackName: 'T', artistName: '', albumName: '', duration: 0, instrumental: false, plainLyrics: 'p', syncedLyrics: null, lyricsfile: null });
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

test('word times survive the trip from the worker', () => {
  const lines = [{ time: 1, text: 'a b', end: 3, words: [{ text: 'a ', start: 1, end: 2 }, { text: 'b', start: 2 }] }];
  assert.deepEqual(parseLyrics({ kind: 'synced', lines }), { kind: 'synced', lines });
  assert.deepEqual(parseLyrics({ kind: 'synced', lines: [{ ...lines[0], words: [{ text: 3 }] }] }), { kind: 'synced', lines: [{ time: 1, text: 'a b', end: 3 }] });
  assert.deepEqual(parseLyrics({ kind: 'synced', lines, native: [{ time: 1, text: 'क ख' }, null] }), { kind: 'synced', lines, native: [{ time: 1, text: 'क ख' }] });
  assert.deepEqual(parseLyrics({ kind: 'plain', text: 'ka', native: 'क' }), { kind: 'plain', text: 'ka', native: 'क' });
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

test('searchesFor goes from the likeliest search to the loosest, without repeating itself', () => {
  assert.deepEqual(searchesFor({ title: 'Halo', artist: 'Beyoncé', album: 'Halo', duration: 0 }), [{ track_name: 'Halo', artist_name: 'Beyoncé' }, { q: 'Beyoncé Halo' }, { track_name: 'Halo' }]);
  assert.deepEqual(searchesFor({ title: 'Paper Moon (From "Some Film")', artist: 'Composer, First Singer & Second Singer', album: 'Some Film (Original Motion Picture Soundtrack)', duration: 0 }), [
    { track_name: 'Paper Moon (From "Some Film")', artist_name: 'Composer, First Singer & Second Singer' },
    { track_name: 'Paper Moon', artist_name: 'Composer' },
    { q: 'Paper Moon Some Film' },
    { q: 'Composer Paper Moon' },
    { track_name: 'Paper Moon', artist_name: 'First Singer' },
    { track_name: 'Paper Moon', artist_name: 'Second Singer' },
    { track_name: 'Paper Moon' },
  ]);
  assert.deepEqual(searchesFor({ title: 'Untitled', artist: '', album: '', duration: 0 }), [{ track_name: 'Untitled' }, { q: 'Untitled' }]);
});
