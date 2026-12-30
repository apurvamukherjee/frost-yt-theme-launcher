import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { LyricLine } from '../src/shared/lyrics.ts';
import { LEAD, phraseAt, score, type Unit } from '../src/shared/phrase.ts';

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

/** Every line as long after the last as `seconds` says, and a last one that nothing follows. */
const song = (seconds: number, text: string, lines = 8) => score(Array.from({ length: lines }, (_, i) => line(1 + i * seconds, text)));
const endOf = (u: Unit) => u.at + u.len;

test('a line with only a start is sung word by word too, one after another, and is done before the next', () => {
  for (const [seconds, words] of [
    [0.4, 12],
    [1, 9],
    [3, 1],
    [3, 7],
    [9, 20],
    [40, 5],
  ]) {
    const [p] = song(seconds, Array(words).fill('la').join(' '));
    assert.equal(p.units.length, words);
    near(p.cue + p.units[0].at, 1 - 0.05, 'the first word starts with the line');
    p.units.forEach((u, i) => i && near(u.at, endOf(p.units[i - 1]), `word ${i + 1} follows the one before it`));
    const over = endOf(p.units.at(-1)!);
    assert.ok(over < p.length, `${words} words in ${seconds} s take ${over} of ${p.length} s`);
    // And nobody takes that long over a few words, however long the wait after them.
    assert.ok(over <= 0.15 + words * 3 * 0.2 * 1.5, `${words} words take ${over} s`);
  }
});

test('lines on top of each other still have words that take some time', () => {
  for (const p of score([line(5, 'one two'), line(5, 'three four'), line(5.1, 'five six'), line(5.1, 'seven')])) for (const u of p.units) assert.ok(u.at >= 0 && u.len > 0, `${u.text} at ${u.at} for ${u.len}`);
});

test('longer words take longer, and the last one longer still', () => {
  const { units } = song(4, 'so extraordinary so')[0];
  near(units[1].len / units[0].len, 14 / 3);
  near(units[2].len / units[0].len, 1.5);
});

test('light runs as fast as the song does', () => {
  const took = (seconds: number) => endOf(song(seconds, 'paper boats on the water')[0].units.at(-1)!);
  assert.ok(took(1.2) < took(2) && took(2) < took(3.2), `${took(1.2)} ${took(2)} ${took(3.2)}`);
  // A long wait after a line, or nothing at all, doesn't slow it down.
  const all = score([0, 2, 4, 6, 8, 10, 30, 32].map((t) => line(1 + t, 'paper boats on the water'))).map((p) => endOf(p.units.at(-1)!));
  assert.ok(Math.max(...all) - Math.min(...all) < 0.3, `${all}`);
});

test('when every line has the same room, a short one is stretched to fill it', () => {
  // Two songs with the same two lines. Here both get five seconds, so the singer draws the short one out.
  const long = 'over the hills and far away we sailed until the morning';
  const short = 'far away we sailed';
  const lit = (room: readonly [number, number]) => {
    let t = 1;
    const lines = Array.from({ length: 12 }, (_, i) => {
      const l = line(t, i % 2 ? short : long);
      t += room[i % 2];
      return l;
    });
    return endOf(score(lines)[1].units.at(-1)!);
  };
  const same = lit([5, 5]);
  assert.ok(same > 3.3 && same < 5, `takes ${same} s of 5`);
  // And here a short line gets less time than a long one, so both are sung as fast.
  const less = lit([5, 1.9]);
  assert.ok(less < 1.9, `takes ${less} s of 1.9`);
});

test('a slow song in Hindi script is lit as slowly as in English letters', () => {
  const took = (text: string) => endOf(song(5, text)[0].units.at(-1)!);
  near(took('तेरे बिना'), took('tere bina'));
});

test('a letter that is a whole syllable takes as long as one', () => {
  const [p] = score([line(1, '夜空'), line(9, 'x')]);
  const [q] = score([line(1, 'yo'), line(9, 'x')]);
  assert.ok(endOf(p.units.at(-1)!) > 1.7 * endOf(q.units[0]));
});

test('a line with word times lights each word at its own moment', () => {
  // The first phrase is the break before the singing.
  const [, q] = score([
    { time: 10, text: 'Paper boats sink', words: [{ text: 'Paper ', start: 10, end: 10.5 }, { text: 'boats ', start: 10.5, end: 11 }, { text: 'sink', start: 12, end: 14 }] },
    line(15, 'next'),
  ]);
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

test('parts of a word that overlap are lit one after another, each from its own start', () => {
  const [p] = score([{ time: 1, text: 'hello', words: [{ text: 'hel', start: 1, end: 1.6 }, { text: 'lo', start: 1.4, end: 2 }] }]);
  const steps = p.units[0].steps!;
  near(steps[1].at - steps[0].at, 0.4);
  near(steps[2].at - steps[0].at, 0.4);
  steps.forEach((s, i) => assert.ok(!i || s.at >= steps[i - 1].at));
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

test('brackets mark the backing vocals', () => {
  assert.deepEqual(score([line(1, 'come back (ooh yeah) now')])[0].units.map((u) => u.aside), [false, false, true, true, false]);
});

test('right-to-left lines are sung word by word, but stay whole with other words among them, whose order boxes would mix up', () => {
  assert.deepEqual(score([line(1, 'שלום לכולם')])[0].units.map((u) => u.text), ['שלום ', 'לכולם']);
  assert.equal(score([line(1, 'שלום my old friend')])[0].units.length, 1);
  const words = [{ text: 'שלום ', start: 1, end: 2 }, { text: 'לכולם', start: 2, end: 4 }];
  near(score([{ time: 1, text: 'שלום לכולם', words }])[0].units[1].len, 2);
});
