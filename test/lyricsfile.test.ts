import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseLyricsfile } from '../src/shared/lyricsfile.ts';

const file = `version: '1.0'
metadata:
  title: Made up
  artist: Nobody
  duration_ms: 60000
  instrumental: false
lines:
- text: Paper boats, don't sink
  start_ms: 12000
  end_ms: 15500
  words:
  - text: 'Paper '
    start_ms: 12000
    end_ms: 12600
  - text: 'boats, '
    start_ms: 12600
    end_ms: 13400
  - text: 'don''t '
    start_ms: 13400
  - text: "si\\u006ek"
    start_ms: 14000
    end_ms: 15500
- text: ''
  start_ms: 16000
  end_ms: null
- text: She said "hello" to me
  start_ms: 20000
plain: |-
  lines:
  - text: not this one
`;

test('a Lyricsfile gives lines and the time of every word', () => {
  assert.deepEqual(parseLyricsfile(file), [
    {
      text: "Paper boats, don't sink",
      time: 12,
      end: 15.5,
      words: [
        { text: 'Paper ', start: 12, end: 12.6 },
        { text: 'boats, ', start: 12.6, end: 13.4 },
        { text: "don't ", start: 13.4 },
        { text: 'sink', start: 14, end: 15.5 },
      ],
    },
    { text: '', time: 16 },
    { text: 'She said "hello" to me', time: 20 },
  ]);
});

test('lists indented under their key read the same', () => {
  const indented = `version: "1.0"\nlines:\n  - text: 'One two'\n    start_ms: 1000\n    words:\n      - text: 'One '\n        start_ms: 1000\n      - text: 'two'\n        start_ms: 1500\n    end_ms: 2000\n  - text: three\n    start_ms: 3000\n`;
  assert.deepEqual(parseLyricsfile(indented), [
    { text: 'One two', time: 1, end: 2, words: [{ text: 'One ', start: 1 }, { text: 'two', start: 1.5 }] },
    { text: 'three', time: 3 },
  ]);
});

test('anything else is left for the plain LRC', () => {
  assert.equal(parseLyricsfile(''), null);
  assert.equal(parseLyricsfile(file.replace("'1.0'", "'2.0'")), null);
  assert.equal(parseLyricsfile("version: '1.0'\nplain: |-\n  words\n"), null);
  assert.equal(parseLyricsfile("version: '1.0'\nlines:\n- text: |-\n    odd\n  start_ms: 1\n"), null);
  assert.equal(parseLyricsfile("version: '1.0'\nlines:\n- text: a\n  start_ms: soon\n"), null);
});

test('words without a time are dropped, and the line kept', () => {
  assert.deepEqual(parseLyricsfile("version: '1.0'\nlines:\n- text: a b\n  start_ms: 1000\n  words:\n  - text: 'a '\n    start_ms: 1000\n  - text: b\n"), [{ text: 'a b', time: 1 }]);
});
