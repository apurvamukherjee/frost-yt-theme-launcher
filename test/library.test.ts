import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseLibrary } from '../src/shared/library.ts';

test('playlists come through once each, and what the page says is checked', () => {
  const got = parseLibrary({ song: 'dQw4w9WgXcQ', playlists: [{ title: ' Gym ', id: 'PLa' }, { title: 'Again', id: 'PLa' }, { title: '', id: 'PLb' }, { title: 'Bad', id: 'x&list=y' }, null] });
  assert.deepEqual(got, { song: 'dQw4w9WgXcQ', playlists: [{ title: 'Gym', id: 'PLa' }] });
  assert.deepEqual(parseLibrary({ song: '"><script>', playlists: 'no' }), { song: null, playlists: [] });
});
