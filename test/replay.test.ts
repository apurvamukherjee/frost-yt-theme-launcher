import assert from 'node:assert/strict';
import { test } from 'node:test';
import { byHour, change, countsAsPlay, listenStep, mergePlays, overTime, parsePlays, prune, summarize, type Play } from '../src/shared/replay.ts';

const DAY = 86_400_000;
const NOW = new Date(2026, 11, 22, 18, 0).getTime();
const play = (daysAgo: number, title: string, artist: string, s = 180): Play => ({ t: NOW - daysAgo * DAY, title, artist, art: null, s });

test('countsAsPlay follows the half-or-four-minutes rule', () => {
  assert.equal(countsAsPlay(100, 200), true);
  assert.equal(countsAsPlay(99, 200), false);
  assert.equal(countsAsPlay(240, 900), true, 'four minutes is enough for a long track');
  assert.equal(countsAsPlay(20, 25), false, 'tracks under 30 s never count');
  assert.equal(countsAsPlay(239, 0), false, 'unknown length needs four minutes');
});

test('summarize ranks songs and artists within the period', () => {
  const plays = [play(0, 'A', 'X'), play(1, 'A', 'X'), play(2, 'B', 'Y', 60), play(10, 'C', 'Z')];
  const week = summarize(plays, 7, NOW);
  assert.equal(week.plays, 3);
  assert.equal(week.minutes, 7);
  assert.deepEqual(week.topSongs.map((s) => [s.title, s.plays]), [['A', 2], ['B', 1]]);
  assert.deepEqual(week.topArtists.map((a) => [a.artist, a.plays, a.minutes]), [['X', 2, 6], ['Y', 1, 1]]);
  assert.equal(summarize(plays, 30, NOW).plays, 4);
});

test('songs group regardless of letter case', () => {
  const s = summarize([play(0, 'Song', 'Band'), play(0, 'song', 'band')], 7, NOW);
  assert.equal(s.topSongs.length, 1);
  assert.equal(s.topSongs[0].plays, 2);
});

test('streak counts consecutive days and survives a day not yet played', () => {
  assert.equal(summarize([play(0, 'A', 'X'), play(1, 'A', 'X'), play(2, 'A', 'X'), play(4, 'A', 'X')], 30, NOW).streak, 3);
  assert.equal(summarize([play(1, 'A', 'X'), play(2, 'A', 'X')], 30, NOW).streak, 2, 'nothing yet today');
  assert.equal(summarize([play(3, 'A', 'X')], 30, NOW).streak, 0);
});

test('prune and parsePlays keep history small and well-formed', () => {
  assert.equal(prune([play(10, 'A', 'X'), play(500, 'B', 'Y')], NOW).length, 1);
  assert.deepEqual(parsePlays([{ t: 1, title: 'A', artist: 'X', s: 3, art: 5 }, { t: 'x' }, null]), [{ t: 1, title: 'A', artist: 'X', art: null, s: 3 }]);
  assert.deepEqual(parsePlays('nope'), []);
});

test('listenStep counts steady playback, not seeks, and sees a song start over', () => {
  assert.deepEqual(listenStep(null, 5), { add: 0, restart: false });
  assert.deepEqual(listenStep(10, 10.25), { add: 0.25, restart: false });
  assert.deepEqual(listenStep(10, 200), { add: 0, restart: false });
  assert.deepEqual(listenStep(100, 50), { add: 0, restart: false });
  assert.deepEqual(listenStep(180, 0.3), { add: 0, restart: true });
  assert.deepEqual(listenStep(8, 0.3), { add: 0, restart: false });
});

test('overTime has a column for every day, quiet ones included', () => {
  const week = overTime([play(0, 'A', 'X', 600), play(2, 'B', 'Y', 300), play(9, 'C', 'Z')], 7, NOW);
  assert.equal(week.length, 7);
  assert.deepEqual(week.map((b) => b.minutes), [0, 0, 0, 0, 5, 0, 10]);
  assert.equal(new Date(week[6].from).getHours(), 0, 'days start at local midnight');
});

test('overTime for all time starts at the first song and goes weekly when long', () => {
  assert.equal(overTime([play(3, 'A', 'X')], 400, NOW).length, 7);
  const long = overTime([play(100, 'A', 'X', 600), play(0, 'B', 'Y', 60)], 400, NOW);
  assert.equal(long[0].days, 7);
  assert.equal(long.reduce((s, b) => s + b.minutes, 0), 11, 'every minute lands in a week');
});

test('byHour goes by the local clock', () => {
  const hours = byHour([play(0, 'A', 'X', 120), play(1, 'B', 'Y', 60), play(40, 'C', 'Z', 600)], 30, NOW);
  assert.equal(hours.length, 24);
  assert.equal(hours[18], 3);
});

test('change compares with the days before, once there are enough of them', () => {
  assert.equal(change([play(0, 'A', 'X', 600)], 7, NOW), null);
  assert.equal(change([play(1, 'A', 'X', 600), play(8, 'B', 'Y', 240), play(20, 'C', 'Z')], 7, NOW), 6);
});

test('mergePlays joins two histories without counting a play twice', () => {
  const [a, b, c] = [play(3, 'A', 'X'), play(2, 'B', 'Y'), play(1, 'C', 'Z')];
  assert.deepEqual(mergePlays([a, c], [b, a]).map((p) => p.title), ['A', 'B', 'C']);
});
