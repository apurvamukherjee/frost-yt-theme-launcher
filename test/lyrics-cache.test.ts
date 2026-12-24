import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fromCache, parseCache, withLyrics, type LyricsCache } from '../src/shared/lyrics-cache.ts';
import type { Lyrics } from '../src/shared/lyrics.ts';

const DAY = 86_400_000;
const NOW = 1_000 * DAY;
const words: Lyrics = { kind: 'plain', text: 'la la' };

test('a hit lasts for months and a miss for days', () => {
  const c = withLyrics(withLyrics({}, 'hit', words, NOW), 'miss', { kind: 'none' }, NOW);
  assert.deepEqual(fromCache(c, 'hit', NOW + 30 * DAY), words);
  assert.equal(fromCache(c, 'hit', NOW + 100 * DAY), null);
  assert.deepEqual(fromCache(c, 'miss', NOW + DAY), { kind: 'none' });
  assert.equal(fromCache(c, 'miss', NOW + 3 * DAY), null);
  assert.equal(fromCache(c, 'toString', NOW), null);
});

test('failures are not remembered', () => {
  assert.deepEqual(withLyrics({}, 'x', { kind: 'error' }, NOW), {});
});

test('the oldest songs make room for new ones', () => {
  let c: LyricsCache = {};
  for (let i = 0; i < 205; i++) c = withLyrics(c, `song ${i}`, words, NOW + i);
  assert.equal(Object.keys(c).length, 200);
  assert.equal(fromCache(c, 'song 0', NOW + 300), null);
  assert.deepEqual(fromCache(c, 'song 204', NOW + 300), words);
});

test('malformed storage is dropped', () => {
  assert.deepEqual(parseCache('nope'), {});
  assert.deepEqual(parseCache({ a: { t: 1, lyrics: words }, b: { t: 'x' }, c: null, d: { t: 1, lyrics: { kind: 'huh' } } }), { a: { t: 1, lyrics: words } });
});
