import assert from 'node:assert/strict';
import { test } from 'node:test';
import { expected, turned, type Reading } from '../src/shared/clock.ts';
import { spring, springAt } from '../src/shared/spring.ts';

const at = (o: Partial<Reading>): Reading => ({ t: 10, at: 1000, rate: 1, running: true, ...o });

test('a reading says where the song will be', () => {
  assert.equal(expected(at({}), 3000), 12);
  assert.equal(expected(at({ rate: 1.5 }), 3000), 13);
  assert.equal(expected(at({ running: false }), 3000), 10);
});

test('nothing is moved while the song does as expected, for however long', () => {
  assert.equal(turned(at({}), at({ t: 10.25, at: 1250 })), false);
  assert.equal(turned(at({}), at({ t: 10 + 3600, at: 1000 + 3_600_000 })), false);
  assert.equal(turned(at({ rate: 0.75 }), at({ rate: 0.75, t: 11.5, at: 3000 })), false);
  assert.equal(turned(at({ running: false }), at({ running: false, at: 60_000 })), false);
});

test('a jump, a stall, a pause and a new speed are all noticed', () => {
  assert.equal(turned(at({}), at({ t: 40, at: 1250 })), true, 'jumped ahead');
  assert.equal(turned(at({}), at({ t: 2, at: 1250 })), true, 'jumped back');
  assert.equal(turned(at({}), at({ t: 10.1, at: 1250 })), true, 'stalled without saying so');
  assert.equal(turned(at({}), at({ t: 10.25, at: 1250, running: false })), true, 'paused');
  assert.equal(turned(at({}), at({ t: 10.25, at: 1250, rate: 1.25 })), true, 'faster');
  assert.equal(turned(at({ running: false }), at({ running: false, t: 30 })), true, 'moved while paused');
});

test('springs start at rest and settle on the mark', () => {
  assert.equal(springAt(0, 200, 20), 0);
  assert.ok(Math.abs(springAt(3, 200, 20) - 1) < 0.001);
  assert.ok(springAt(0.25, 200, 12) > 1, 'a loose one overshoots');
  const s = spring(200, 20);
  assert.match(s.easing, /^linear\(0, [\d., ]+, 1\)$/);
  assert.ok(s.ms > 300 && s.ms < 900);
  assert.ok(spring(200, 60).ms > 0);
});
