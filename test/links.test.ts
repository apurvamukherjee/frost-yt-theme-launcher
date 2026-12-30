import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseLinks, toUrl } from '../src/shared/links.ts';

test('addresses can be typed the way people type them', () => {
  assert.equal(toUrl('github.com'), 'https://github.com/');
  assert.equal(toUrl(' example.com:8080/a?b=c '), 'https://example.com:8080/a?b=c');
  assert.equal(toUrl('http://example.com'), 'http://example.com/');
  assert.equal(toUrl('localhost:3000'), 'http://localhost:3000/');
});

test('only web pages count', () => {
  for (const bad of ['', 'two words', 'word', 'javascript:alert(1)', 'data:text/html,x', 'chrome://settings', 'file:///etc/hosts', 'https://']) assert.equal(toUrl(bad), null, bad);
});

test('stored links are checked again', () => {
  assert.deepEqual(parseLinks([{ url: 'javascript:alert(1)', title: 'x' }, { url: 'https://www.figma.com/', title: ' ' }, null]), [{ url: 'https://www.figma.com/', title: 'figma.com' }]);
});
