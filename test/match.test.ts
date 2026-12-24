import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rank, score } from '../src/shared/match.ts';

test('closer matches score higher', () => {
  const order = ['Rain', 'Rainbow', 'Purple Rain', 'Terrain'].map((t) => score('rain', t));
  assert.deepEqual([...order].sort((a, b) => b - a), order);
  assert.equal(score('rain', 'Sunshine'), 0);
  assert.equal(score('  ', 'Rain'), 0);
});

test('accents, case and apostrophes do not matter', () => {
  assert.ok(score('beyonce', 'Beyoncé') > 0);
  assert.ok(score('dont stop', 'Don’t Stop') > 0);
});

test('initials and scattered words find things too', () => {
  assert.ok(score('lr', 'Listening Room') > 0);
  assert.ok(score('sleep 30', 'Sleep in 30 minutes') > 0);
});

test('rank looks at other names, but trusts the title more', () => {
  const items = [
    { title: 'Mini player', also: 'picture in picture' },
    { title: 'Picture This', also: 'Blondie' },
    { title: 'Next song' },
  ];
  assert.deepEqual(rank('picture', items, 5).map((i) => i.title), ['Picture This', 'Mini player']);
  assert.equal(rank('i', items, 1).length, 1);
});
