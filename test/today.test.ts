import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dayKey, lastDays } from '../src/shared/day.ts';
import { addTask, MAX_TASKS, MAX_TEXT, parseToday } from '../src/shared/today.ts';

const stored = { day: '2026-12-29', goal: 'Ship it', tasks: [{ id: 'a', text: 'Done', done: true }, { id: 'b', text: 'Not yet', done: false }] };

test('days are local, and a week crosses the month', () => {
  assert.equal(dayKey(new Date(2026, 0, 5, 23, 59).getTime()), '2026-01-05');
  assert.deepEqual(lastDays(3, new Date(2026, 2, 1, 0, 1).getTime()), ['2026-02-27', '2026-02-28', '2026-03-01']);
});

test('the same day keeps everything', () => {
  assert.deepEqual(parseToday(stored, '2026-12-29'), stored);
});

test('a new day drops the goal and what was finished, and keeps the rest', () => {
  assert.deepEqual(parseToday(stored, '2026-12-30'), { day: '2026-12-30', goal: '', tasks: [stored.tasks[1]] });
});

test('nonsense in storage is an empty day', () => {
  for (const v of [null, 5, { tasks: 'x' }, { tasks: [null, { id: 1, text: 'a' }, { id: 'a', text: '  ' }] }]) assert.deepEqual(parseToday(v, 'd').tasks, []);
});

test('a full list always fits in one synced item', () => {
  let day = parseToday(null, '2026-12-30');
  for (let i = 0; i < MAX_TASKS + 5; i++) day = addTask(day, 'म'.repeat(MAX_TEXT + 50), `id-${i}-xxxx`);
  assert.equal(day.tasks.length, MAX_TASKS);
  // chrome.storage.sync.QUOTA_BYTES_PER_ITEM, which counts the key as well.
  assert.ok(new TextEncoder().encode(`verglas:today${JSON.stringify({ ...day, goal: 'म'.repeat(MAX_TEXT) })}`).length < 8192);
});
