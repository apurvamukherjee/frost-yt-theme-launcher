import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatSpeed, markLoop, NO_LOOP, parseSpeed, stepSpeed, untilJump } from '../src/shared/practice.ts';

test('one key marks the start, then the end, then lets go', () => {
  const start = markLoop(NO_LOOP, 30);
  assert.deepEqual(start, { a: 30, b: null });
  const both = markLoop(start, 42.5);
  assert.deepEqual(both, { a: 30, b: 42.5 });
  assert.deepEqual(markLoop(both, 35), NO_LOOP);
});

test('a double press or a press further back moves the start instead', () => {
  assert.deepEqual(markLoop({ a: 30, b: null }, 30.4), { a: 30.4, b: null });
  assert.deepEqual(markLoop({ a: 30, b: null }, 12), { a: 12, b: null });
});

test('playback jumps back at the end, and seeking away leaves the loop', () => {
  const loop = { a: 30, b: 40 };
  assert.equal(untilJump(loop, 39.8)!.toFixed(1), '0.2');
  assert.equal(untilJump(loop, 40.2), 0);
  assert.equal(untilJump(loop, 90), null);
  assert.equal(untilJump(loop, 5), null);
  assert.equal(untilJump({ a: 30, b: null }, 35), null);
});

test('speeds step through the list and stop at its ends', () => {
  assert.equal(stepSpeed(1, 1), 1.1);
  assert.equal(stepSpeed(1, -1), 0.9);
  assert.equal(stepSpeed(1.2, 1), 1.25, 'from a speed set elsewhere');
  assert.equal(stepSpeed(2, 1), 2);
  assert.equal(stepSpeed(0.5, -1), 0.5);
  assert.equal(parseSpeed(1.25), 1.25);
  assert.equal(parseSpeed(16), null);
  assert.equal(parseSpeed('1'), null);
  assert.equal(formatSpeed(1.25), '1.25×');
});
