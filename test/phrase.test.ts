import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { LyricLine } from '../src/shared/lyrics.ts';
import { LEAD, phraseAt, reworded, score } from '../src/shared/phrase.ts';

const near = (a: number, b: number, what?: string) => assert.ok(Math.abs(a - b) < 1e-6, `${what ?? ''} ${a} is not ${b}`);
const line = (time: number, text: string): LyricLine => ({ time, text });

test('a line takes over just before its time, and holds until the next', () => {
  const p = score([line(2, 'one two'), line(5, 'three')]);
  near(p[0].cue, 2 - LEAD);
  near(p[0].length, 3);
  assert.equal(p[1].length, Infinity);
  assert.equal(phraseAt(p, 1), -1);
  assert.equal(phraseAt(p, 1.81), 0);
  assert.equal(phraseAt(p, 4.79), 0);
  assert.equal(phraseAt(p, 4.81), 1);
  assert.equal(phraseAt(p, 999), 1);
  assert.equal(phraseAt([], 3), -1);
});

test('a line with only a start is fully lit early, however short or long it is', () => {
  for (const [seconds, words] of [
    [0.4, 12],
    [1, 9],
    [3, 1],
    [3, 7],
    [9, 20],
    [40, 5],
  ]) {
    const [p] = score([line(1, Array(words).fill('la').join(' ')), line(1 + seconds, 'next')]);
    assert.equal(p.timed, false);
    assert.equal(p.units.length, words);
    const lit = Math.max(...p.units.map((u) => u.at + u.len));
    assert.ok(lit <= Math.max(0.25, Math.min(seconds * 0.5, 1.5)) + 1e-9, `${words} words in ${seconds}s are lit after ${lit}s`);
    p.units.forEach((u, i) => assert.ok(!i || u.at >= p.units[i - 1].at));
  }
});

test('held lines swell and busy ones do not', () => {
  const [held, busy] = score([line(1, 'Stay'), line(7, 'a great many words going by very quickly here'), line(9, 'x')]);
  assert.ok(held.swell > 0.9);
  assert.equal(busy.swell, 0);
});

test('a line with word times lights each word at its own moment', () => {
  // The first phrase is the break before the singing.
  const [, q] = score([
    { time: 10, text: 'Paper boats sink', words: [{ text: 'Paper ', start: 10, end: 10.5 }, { text: 'boats ', start: 10.5, end: 11 }, { text: 'sink', start: 12, end: 14 }] },
    line(15, 'next'),
  ]);
  assert.equal(q.timed, true);
  assert.deepEqual(q.units.map((u) => u.text), ['Paper ', 'boats ', 'sink']);
  // In song time each word is lit from its own start, less the same small lead, whatever the line's cue is.
  q.units.forEach((u, i) => near(q.cue + u.at, [10, 10.5, 12][i] - 0.05, u.text));
  near(q.units[2].at + q.units[2].len + q.cue, 13.95);
  assert.equal(q.units[0].hold, 0);
  assert.ok(q.units[2].hold > 0.5);
  assert.equal(q.end, 14);
});

test('a long word is not a held one', () => {
  const [p] = score([{ time: 1, text: 'extraordinary oh', words: [{ text: 'extraordinary ', start: 1, end: 2.1 }, { text: 'oh', start: 2.1, end: 3.2 }] }]);
  assert.equal(p.units[0].hold, 0);
  assert.ok(p.units[1].hold > 0.3);
});

test('parts of one word stay together and keep their own times', () => {
  const [p] = score([{ time: 1, text: 'hello you', words: [{ text: 'hel', start: 1, end: 1.4 }, { text: 'lo', start: 1.6, end: 2 }, { text: ' you', start: 2, end: 3 }] }]);
  assert.deepEqual(p.units.map((u) => u.text), ['hello ', 'you']);
  assert.deepEqual(p.units[0].steps!.map((s) => s.share), [0, 0.6, 0.6, 1]);
  near(p.units[0].steps![2].at - p.units[0].steps![0].at, 0.6);
});

test('several words under one time share it, and unspaced scripts can still break', () => {
  const [p] = score([{ time: 1, text: 'one three', words: [{ text: 'one three', start: 1, end: 1.8 }] }]);
  assert.deepEqual(p.units.map((u) => u.text), ['one ', 'three']);
  near(p.units[1].at - p.units[0].at, 0.3);
  const [q] = score([{ time: 1, text: '夜空の星', words: [{ text: '夜空', start: 1, end: 2 }, { text: 'の', start: 2, end: 2.5 }, { text: '星', start: 2.5, end: 4 }] }]);
  assert.deepEqual(q.units.map((u) => u.text), ['夜空', 'の', '星']);
});

test('the next line waits for a voice that is known to be still singing', () => {
  const p = score([
    { time: 1, text: 'a', words: [{ text: 'a', start: 1, end: 4.9 }] },
    { time: 5, text: 'b', words: [{ text: 'b', start: 5, end: 5.05 }] },
    { time: 5.1, text: 'c', words: [{ text: 'c', start: 5.1 }] },
  ]);
  near(p[1].cue, 4.9);
  assert.ok(p[2].cue >= 5.05 && p[2].cue <= 5.1);
  p.forEach((x, i) => assert.ok(!i || x.cue >= p[i - 1].cue));
});

test('a known silence shows as a break and an unknown one does not', () => {
  const timed = score([{ time: 1, text: 'a', words: [{ text: 'a', start: 1, end: 2 }] }, line(20, 'b')]);
  assert.deepEqual(timed.map((p) => p.text), ['a', '', 'b']);
  assert.deepEqual(score([line(1, 'a'), line(20, 'b')]).map((p) => p.text), ['a', 'b']);
  assert.deepEqual(score([line(12, 'a')]).map((p) => p.text), ['', 'a']);
});

test('other words for a line keep its times only when they match one for one', () => {
  const [p] = score([{ time: 1, text: 'x y', words: [{ text: 'x ', start: 1, end: 2 }, { text: 'y', start: 2, end: 3 }] }]);
  const same = reworded(p, 'ex why');
  assert.equal(same.timed, true);
  assert.deepEqual(same.units.map((u) => [u.text, u.at]), [['ex ', p.units[0].at], ['why', p.units[1].at]]);
  assert.equal(reworded(p, 'only one of them').timed, false);
  assert.equal(reworded(p, p.text), p);
});

test('right-to-left lines stay whole, and brackets mark the backing vocals', () => {
  assert.equal(score([line(1, 'שלום לכולם')])[0].units.length, 1);
  assert.deepEqual(score([line(1, 'come back (ooh yeah) now')])[0].units.map((u) => u.aside), [false, false, true, true, false]);
});
