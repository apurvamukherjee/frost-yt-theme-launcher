import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HOME_DEFAULTS, moveTo, nudge, sanitizeHome, WIDGETS } from '../src/shared/home.ts';

const ids = WIDGETS.map((w) => w.id);

test('nothing stored gives the page as it ships', () => {
  for (const raw of [undefined, null, 'x', {}, []]) assert.deepEqual(sanitizeHome(raw), HOME_DEFAULTS);
});

test('a good layout comes back as it was', () => {
  const home = { on: false, face: 'words' as const, hours: '12' as const, zones: ['Asia/Tokyo'], source: 'sky' as const, scene: 'still' as const, ice: 0, order: [...ids].reverse(), hidden: ['mail' as const], wide: [] };
  assert.deepEqual(sanitizeHome(home), home);
});

test('bad values are put right one at a time', () => {
  const home = sanitizeHome({ on: 1, face: 'sundial', ice: 400, zones: ['Mars/Olympus', 'Europe/London', 3, 'Asia/Tokyo', 'Asia/Kolkata', 'Asia/Dubai'], order: ['mail', 'mail', 'gone', 'now'], hidden: ['gone', 'tabs'] });
  assert.equal(home.on, true);
  assert.equal(home.face, 'thaw');
  assert.equal(home.ice, 100);
  assert.deepEqual(home.zones, ['Europe/London', 'Asia/Tokyo', 'Asia/Kolkata']);
  assert.deepEqual(home.order.slice(0, 2), ['mail', 'now']);
  assert.deepEqual([...home.order].sort(), [...ids].sort(), 'every widget has a place, once');
  assert.deepEqual(home.hidden, ['tabs']);
});

test('a dragged widget lands where it was dropped, from either side', () => {
  assert.deepEqual(moveTo(['now', 'today', 'focus', 'music'], 'now', 'focus'), ['today', 'focus', 'now', 'music']);
  assert.deepEqual(moveTo(['now', 'today', 'focus', 'music'], 'music', 'today'), ['now', 'music', 'today', 'focus']);
});

test('the move buttons step over hidden widgets and stop at the ends', () => {
  assert.deepEqual(nudge(['now', 'today', 'focus'], ['today'], 'now', 1), ['today', 'focus', 'now']);
  assert.deepEqual(nudge(['now', 'today'], [], 'now', -1), ['now', 'today']);
});
