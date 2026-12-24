import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readBackup, writeBackup } from '../src/shared/backup.ts';
import { DEFAULTS } from '../src/shared/settings.ts';

const play = { t: 5, title: 'A', artist: 'X', art: null, s: 100 };

test('a backup reads back as it was written', () => {
  const b = { settings: { ...DEFAULTS, theme: 'onyx' as const }, plays: [play], nudges: { 'a\u0000x': 0.5 } };
  assert.deepEqual(readBackup(writeBackup(b)), b);
});

test('other files are turned away', () => {
  assert.equal(readBackup('not json'), null);
  assert.equal(readBackup('null'), null);
  assert.equal(readBackup('{"plays":[]}'), null);
});

test('what is inside is still checked', () => {
  const b = readBackup(JSON.stringify({ kind: 'frost-backup', settings: { theme: 'nope' }, plays: [play, { t: 'x' }], nudges: { a: 999, b: 1 } }))!;
  assert.equal(b.settings.theme, DEFAULTS.theme);
  assert.deepEqual(b.plays, [play]);
  assert.deepEqual(b.nudges, { b: 1 });
});
