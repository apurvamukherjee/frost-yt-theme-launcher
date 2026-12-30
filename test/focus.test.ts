import assert from 'node:assert/strict';
import { test } from 'node:test';
import { after, formatClock, parseFocus } from '../src/shared/focus.ts';

test('work leads to a break, and a break to nothing', () => {
  const rest = after({ mode: 'focus', endsAt: 0, minutes: 30 }, 1000);
  assert.deepEqual(rest, { mode: 'break', endsAt: 1000 + 5 * 60_000 });
  assert.deepEqual(after(rest, 2000), { mode: 'off' });
});

test('only a whole timer is believed', () => {
  assert.deepEqual(parseFocus({ mode: 'focus', endsAt: 5, minutes: 45 }), { mode: 'focus', endsAt: 5, minutes: 45 });
  for (const v of [null, {}, { mode: 'focus', endsAt: 5, minutes: 7 }, { mode: 'focus', minutes: 30 }, { mode: 'nap', endsAt: 5 }]) assert.deepEqual(parseFocus(v), { mode: 'off' });
});

test('the clock counts down to nought and stays there', () => {
  assert.equal(formatClock(30 * 60_000), '30:00');
  assert.equal(formatClock(61_001), '1:02');
  assert.equal(formatClock(-5), '0:00');
});
