import assert from 'node:assert/strict';
import { test } from 'node:test';
import { clockDigits, timeInWords } from '../src/shared/time-words.ts';

test('the time reads the way people say it', () => {
  for (const [h, m, said] of [
    [0, 0, 'It’s midnight'],
    [12, 4, 'It’s noon'],
    [9, 0, 'It’s nine o’clock'],
    [16, 22, 'It’s twenty past four'],
    [14, 55, 'It’s five to three'],
    [11, 45, 'It’s quarter to noon'],
    [23, 59, 'It’s five to midnight'],
    [12, 30, 'It’s half past noon'],
  ] as const)
    assert.equal(timeInWords(h, m), said);
});

test('digits in both kinds of day', () => {
  const at = (h: number) => new Date(2026, 0, 1, h, 5);
  assert.deepEqual(clockDigits(at(0), true), { hours: '12', minutes: '05', half: 'AM' });
  assert.deepEqual(clockDigits(at(13), true), { hours: '1', minutes: '05', half: 'PM' });
  assert.deepEqual(clockDigits(at(9), false), { hours: '09', minutes: '05', half: '' });
});
