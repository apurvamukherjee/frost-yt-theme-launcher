import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mergePage, readBackup, writeBackup, type HomePage } from '../src/shared/backup.ts';
import { HOME_DEFAULTS } from '../src/shared/home.ts';
import { DEFAULTS } from '../src/shared/settings.ts';

const NOW = new Date(2026, 11, 30, 12).getTime();
const page: HomePage = {
  home: { ...HOME_DEFAULTS, face: 'flip' },
  today: { day: '2026-12-30', goal: 'Ship', tasks: [{ id: 'a', text: 'Test', done: true }] },
  links: [{ url: 'https://github.com/', title: 'github' }],
  time: { '2026-12-29': { 'github.com': 60 } },
  sets: [{ id: 's', t: 5, tabs: [{ url: 'https://example.com/', title: 'Example' }] }],
};

const play = { t: 5, title: 'A', artist: 'X', art: null, s: 100 };

test('a backup reads back as it was written', () => {
  const b = { settings: { ...DEFAULTS, theme: 'onyx' as const }, plays: [play], nudges: { 'a\u0000x': 0.5 }, page };
  assert.deepEqual(readBackup(writeBackup(b), NOW), b);
});

test('other files are turned away', () => {
  assert.equal(readBackup('not json', NOW), null);
  assert.equal(readBackup('null', NOW), null);
  assert.equal(readBackup('{"plays":[]}', NOW), null);
});

test('what is inside is still checked', () => {
  const b = readBackup(JSON.stringify({ kind: 'frost-backup', settings: { theme: 'nope' }, plays: [play, { t: 'x' }], nudges: { a: 999, b: 1 } }), NOW)!;
  assert.equal(b.settings.theme, DEFAULTS.theme);
  assert.deepEqual(b.plays, [play]);
  assert.deepEqual(b.nudges, { b: 1 });
  assert.equal(b.page, null, 'a backup from before the home page leaves the one here alone');
});

test('restoring a home page loses nothing made here, and twice is the same as once', () => {
  const here: HomePage = {
    home: { ...HOME_DEFAULTS },
    today: { day: '2026-12-30', goal: 'Rest', tasks: [{ id: 'b', text: 'Walk', done: false }] },
    links: [{ url: 'https://figma.com/', title: 'figma' }],
    time: { '2026-12-29': { 'github.com': 90 } },
    sets: [],
  };
  const once = mergePage(here, page);
  assert.equal(once.home.face, 'flip');
  assert.equal(once.today.goal, 'Rest');
  assert.deepEqual(once.today.tasks.map((t) => t.id), ['b', 'a']);
  assert.deepEqual(once.links.map((l) => l.title), ['figma', 'github']);
  assert.deepEqual(once.time, { '2026-12-29': { 'github.com': 90 } });
  assert.equal(once.sets.length, 1);
  assert.deepEqual(mergePage(once, page), once);
});
