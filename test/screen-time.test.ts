import assert from 'node:assert/strict';
import { test } from 'node:test';
import { credit, mergeDays, parseDays, siteOf, topSites, totalOf } from '../src/shared/screen-time.ts';

const noon = new Date(2026, 11, 30, 12).getTime();

test('a site is a host, and only for web pages', () => {
  assert.equal(siteOf('https://www.github.com/a?b#c'), 'github.com');
  for (const url of [undefined, '', 'chrome://settings', 'chrome-extension://abc/tab.html', 'file:///a']) assert.equal(siteOf(url), null);
});

test('time goes to the site that was in front', () => {
  let days = credit({}, { site: 'a.com', since: noon }, noon + 60_000);
  days = credit(days, { site: 'a.com', since: noon + 60_000 }, noon + 75_500);
  days = credit(days, { site: null, since: noon }, noon + 60_000);
  assert.deepEqual(days, { '2026-12-30': { 'a.com': 75.5 } });
});

test('a night asleep isn’t eight hours of reading, and a clock set back takes nothing away', () => {
  assert.deepEqual(credit({}, { site: 'a.com', since: noon }, noon + 8 * 3_600_000), { '2026-12-30': { 'a.com': 90 } });
  assert.deepEqual(credit({}, { site: 'a.com', since: noon }, noon - 5000), {});
});

test('old days and bad entries are dropped', () => {
  assert.deepEqual(parseDays({ '2026-12-29': { 'a.com': 5, 'b.com': 'x', 'c.com': -1 }, '2025-01-01': { 'a.com': 5 }, nope: { 'a.com': 5 }, '2026-12-28': null }, noon), { '2026-12-29': { 'a.com': 5 } });
});

test('totals, the top sites, and two records as one', () => {
  assert.equal(totalOf({ a: 1, b: 2 }), 3);
  assert.equal(totalOf(undefined), 0);
  assert.deepEqual(topSites({ a: 1, b: 3, c: 2 }, 2), [['b', 3], ['c', 2]]);
  assert.deepEqual(mergeDays({ d: { a: 5 } }, { d: { a: 3, b: 1 }, e: { a: 1 } }), { d: { a: 5, b: 1 }, e: { a: 1 } });
});
