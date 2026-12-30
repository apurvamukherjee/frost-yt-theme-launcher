import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bySite, duplicates, isLoose, parseSets, setName, toSet, type OpenTab } from '../src/shared/tab-tray.ts';

let next = 1;
const tab = (url: string, more: Partial<OpenTab> = {}): OpenTab => ({ id: next++, url, title: url, active: false, pinned: false, audible: false, discarded: false, lastAccessed: 0, windowId: 1, ...more });

test('tabs gather by site, the most first, without the browser’s own pages', () => {
  const sites = bySite([tab('https://a.com/1'), tab('https://b.com/1'), tab('https://www.b.com/2'), tab('chrome://settings')]);
  assert.deepEqual(sites.map((s) => [s.site, s.tabs.length]), [['b.com', 2], ['a.com', 1]]);
});

test('a tab in front, pinned or playing sound is never touched', () => {
  assert.ok(isLoose(tab('https://a.com')));
  for (const more of [{ active: true }, { pinned: true }, { audible: true }, { id: undefined }]) assert.ok(!isLoose(tab('https://a.com', more)));
});

test('one copy of a page always stays: the one that can’t be closed, or the last one used', () => {
  const [old, late, other] = [tab('https://a.com/x', { lastAccessed: 1 }), tab('https://a.com/x', { lastAccessed: 9 }), tab('https://a.com/y')];
  assert.deepEqual(duplicates([old, late, other]), [old]);
  const pinned = tab('https://a.com/x', { pinned: true });
  assert.deepEqual(duplicates([old, late, pinned]).map((t) => t.id).sort(), [old.id, late.id].sort());
  assert.deepEqual(duplicates([tab('https://a.com/#one'), tab('https://a.com/#two')]), [], 'places in one page can differ');
});

test('a set put away reads back, and bad ones don’t', () => {
  const set = toSet([tab('https://a.com/1'), tab('https://b.com/'), tab('https://c.com/'), tab('chrome://settings')], 's', 7);
  assert.equal(set.tabs.length, 3);
  assert.deepEqual(parseSets([set, null, { id: 'x', t: 1, tabs: [{ url: 'javascript:alert(1)' }] }]), [set]);
  assert.equal(setName(set), 'a.com, b.com and 1 more');
});
