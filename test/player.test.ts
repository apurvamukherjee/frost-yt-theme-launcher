import assert from 'node:assert/strict';
import { test } from 'node:test';
import { COMMANDS, parseControl, parseNotice } from '../src/shared/player.ts';
import { fadeFactor, FADE_MS, formatLeft, parseSleepChoice, sleepLeft, startSleep } from '../src/shared/sleep.ts';

test('parseControl accepts only well-formed controls', () => {
  assert.deepEqual(parseControl({ do: 'toggle' }), { do: 'toggle' });
  assert.deepEqual(parseControl({ do: 'seek', to: 12.5 }), { do: 'seek', to: 12.5 });
  assert.equal(parseControl({ do: 'seek', to: -1 }), null);
  assert.equal(parseControl({ do: 'seek', to: Infinity }), null);
  assert.deepEqual(parseControl({ do: 'sleep', choice: 30 }), { do: 'sleep', choice: 30 });
  assert.equal(parseControl({ do: 'sleep', choice: 31 }), null);
  assert.deepEqual(parseControl({ do: 'room' }), { do: 'room' });
  assert.deepEqual(parseControl({ do: 'speed', to: 1.5 }), { do: 'speed', to: 1.5 });
  assert.equal(parseControl({ do: 'speed', to: 8 }), null);
  assert.equal(parseControl({ do: 'eject' }), null);
  assert.equal(parseControl('toggle'), null);
});

test('every manifest command maps to a valid control', () => {
  for (const c of Object.values(COMMANDS)) assert.deepEqual(parseControl(c), c);
});

test('sleep timer counts down by the clock or by the song', () => {
  const t = startSleep(15, 1000);
  assert.deepEqual(t, { mode: 'timer', endsAt: 1000 + 15 * 60_000 });
  assert.equal(sleepLeft(t, 1000 + 60_000, null), 14 * 60_000);
  assert.equal(sleepLeft(t, 1e12, null), 0);
  assert.equal(sleepLeft(startSleep('track', 0), 0, 4200), 4200);
  assert.equal(sleepLeft(startSleep('track', 0), 0, null), null);
  assert.equal(sleepLeft(startSleep('off', 0), 0, 10), null);
});

test('fade eases from full volume to silence', () => {
  assert.equal(fadeFactor(FADE_MS + 1), 1);
  assert.equal(fadeFactor(0), 0);
  assert.equal(fadeFactor(-5), 0);
  const half = fadeFactor(FADE_MS / 2);
  assert.ok(half > 0 && half < 0.5);
});

test('sleep choices and labels', () => {
  assert.equal(parseSleepChoice('track'), 'track');
  assert.equal(parseSleepChoice('15'), null);
  assert.equal(formatLeft(44_100), '45 s');
  assert.equal(formatLeft(22 * 60_000 + 1), '23 min');
});

test('parseNotice keeps only safe, bounded fields', () => {
  assert.equal(parseNotice({ title: ' ' }), null);
  assert.deepEqual(parseNotice({ title: 'Song', artist: 7, art: 'javascript:alert(1)' }), { title: 'Song', artist: '', art: null });
  assert.equal(parseNotice({ title: 'x'.repeat(500) })!.title.length, 200);
});
