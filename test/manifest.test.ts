import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { COMMANDS } from '../src/shared/player.ts';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const manifest = JSON.parse(read('public/manifest.json'));

// Chrome refuses the whole extension, or cuts it short, when these are broken, and nothing else would say so.

test('the manifest stays inside Chrome’s limits', () => {
  assert.ok(manifest.description.length <= 132, `description is ${manifest.description.length} characters, over 132`);
  const suggested = Object.values<{ suggested_key?: unknown }>(manifest.commands).filter((c) => c.suggested_key);
  assert.ok(suggested.length <= 4, `${suggested.length} suggested shortcuts, over 4`);
});

test('every shortcut does something, and everything a shortcut can do is offered', () => {
  assert.deepEqual(Object.keys(manifest.commands).sort(), Object.keys(COMMANDS).sort());
});

test('the Listening Room has a key of its own, the same one the page answers to', () => {
  const command = manifest.commands['listening-room'];
  assert.equal(command.suggested_key.default, 'Alt+Shift+L');
  assert.deepEqual(COMMANDS['listening-room'], { do: 'room' });
  // Chrome only lets media-style keys work while another app is in front.
  assert.ok(!command.global);
});

test('the build makes every script the extension loads', () => {
  const build = read('scripts/build.mjs');
  const scripts = [manifest.background.service_worker, ...manifest.content_scripts.flatMap((c: { js: string[] }) => c.js)];
  const pages = [manifest.action.default_popup, manifest.chrome_url_overrides.newtab];
  for (const page of pages) assert.match(build, new RegExp(page.replace('.', '\\.')), `${page} isn’t copied`);
  scripts.push(...pages.map((p: string) => p.replace('.html', '.js')));
  for (const file of scripts) assert.match(build, new RegExp(`\\b${file.replace('.js', '')}: join\\(`), `${file} isn’t built`);
});

test('what the home page needs is asked for when it’s turned on, not when Verglas is installed', () => {
  assert.deepEqual(manifest.optional_permissions, ['tabs', 'tabGroups']);
  assert.deepEqual(manifest.optional_host_permissions, ['https://mail.google.com/*']);
  for (const p of [...manifest.permissions, ...manifest.host_permissions]) assert.ok(!/^tabs$|^tabGroups$|mail\.google|<all_urls>/.test(p), `${p} is asked for up front`);
});

test('the version is the same everywhere', () => {
  const lock = JSON.parse(read('package-lock.json'));
  for (const v of [JSON.parse(read('package.json')).version, lock.version, lock.packages[''].version]) assert.equal(v, manifest.version);
});

test('only the art helper runs in the page’s own world', () => {
  const inPage = manifest.content_scripts.filter((c: { world?: string }) => c.world === 'MAIN');
  assert.deepEqual(inPage.flatMap((c: { js: string[] }) => c.js), ['page.js']);
});
