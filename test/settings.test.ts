import assert from 'node:assert/strict';
import { test } from 'node:test';
import { artAtSize, formatSpan, formatTime, parseTime, splitByline } from '../src/shared/art.ts';
import { DEFAULTS, sanitize } from '../src/shared/settings.ts';

test('sanitize fills defaults and rejects bad values', () => {
  assert.deepEqual(sanitize(undefined), DEFAULTS);
  const s = sanitize({ theme: 'nope', glass: 'clear', backdropStrength: 400, motion: 'yes', accent: 'pink', appearance: 'auto', visualizer: 1 });
  assert.equal(s.theme, DEFAULTS.theme);
  assert.equal(s.glass, 'clear');
  assert.equal(s.backdropStrength, 100);
  assert.equal(s.motion, DEFAULTS.motion);
  assert.equal(s.accent, 'pink');
  assert.equal(s.appearance, 'auto');
  assert.equal(s.visualizer, false);
});

test('custom colours are kept in range', () => {
  const s = sanitize({ theme: 'custom', custom: { hue: 720, depth: -5, accent: 'red' } });
  assert.deepEqual(s.custom, { hue: 359, depth: 0, accent: DEFAULTS.custom.accent });
  assert.equal(s.theme, 'custom');
});

test('artAtSize upsizes Google-hosted artwork only', () => {
  assert.equal(
    artAtSize('https://yt3.googleusercontent.com/abc=w60-h60-l90-rj', 544),
    'https://yt3.googleusercontent.com/abc=w544-h544-l90-rj',
  );
  assert.equal(artAtSize('https://lh3.googleusercontent.com/x=s120', 400), 'https://lh3.googleusercontent.com/x=s400');
  const yt = 'https://i.ytimg.com/vi/abc/sddefault.jpg';
  assert.equal(artAtSize(yt, 544), yt);
});

test('formatTime', () => {
  assert.equal(formatTime(0), '0:00');
  assert.equal(formatTime(185.9), '3:05');
  assert.equal(formatTime(3725), '1:02:05');
  assert.equal(formatTime(NaN), '0:00');
});

test('splitByline', () => {
  assert.deepEqual(splitByline('Katy Perry • I Kissed A Girl (3-Track) • 2008'), { artist: 'Katy Perry', album: 'I Kissed A Girl (3-Track)' });
  assert.deepEqual(splitByline('Two Feet'), { artist: 'Two Feet', album: '' });
  assert.deepEqual(splitByline('Two Feet • 1.2M views • 9K likes'), { artist: 'Two Feet', album: '' }, 'a video has no album');
});

test('parseTime and formatSpan', () => {
  assert.equal(parseTime('3:45'), 225);
  assert.equal(parseTime(' 1:02:03 '), 3723);
  assert.equal(parseTime('Live'), 0);
  assert.equal(formatSpan(20), '1 min');
  assert.equal(formatSpan(41 * 60), '41 min');
  assert.equal(formatSpan(3900), '1 hr 5 min');
  assert.equal(formatSpan(7200), '2 hr');
});
