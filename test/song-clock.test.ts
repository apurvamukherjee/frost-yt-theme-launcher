import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { beforeEach, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

/*
 * YouTube's player, as its own code works: one video element, and for each song the point on that element's clock where it
 * starts. A song you choose gets a fresh stream and starts at 0. One that follows by itself, for a Premium listener, is added
 * to the end of the stream that's playing, so the element counts straight on from the song before.
 */
const video = { currentTime: 0, duration: 0, paused: false, ended: false, seeking: false, readyState: 4, playbackRate: 1, volume: 1 };
let start = 0;
let length = 0;
let advert = false;
let info = '';
const player = {
  getCurrentTime: () => video.currentTime - start,
  getDuration: () => length,
  seekTo: (t: number) => void (video.currentTime = t + start),
};
let asked: typeof player | null = player;

class Page extends EventTarget {
  hidden = false;
  querySelector(sel: string): unknown {
    if (sel.includes(':not(.ad-showing)')) return advert ? null : asked;
    if (sel.includes('ad-showing')) return advert ? player : null;
    if (sel.includes('video')) return video;
    return sel.includes('time-info') ? { textContent: info } : null;
  }
}
Object.assign(globalThis, { document: new Page(), window: globalThis });

const src = (file: string) => JSON.stringify(fileURLToPath(new URL(`../src/content/${file}`, import.meta.url)));
const { outputFiles } = await build({
  // page.ts runs in the page's own world, and answers what the rest of Verglas asks.
  stdin: { contents: `import ${src('page.ts')}; export { seek, songTime } from ${src('track.ts')}; export { readSong } from ${src('clock.ts')}; export { SleepTimer } from ${src('sleep.ts')};`, resolveDir: '.' },
  bundle: true,
  format: 'esm',
  write: false,
});
type Real = Pick<typeof import('../src/content/track.ts') & typeof import('../src/content/clock.ts') & typeof import('../src/content/sleep.ts'), 'seek' | 'songTime' | 'readSong' | 'SleepTimer'>;
const { seek, songTime, readSong, SleepTimer } = (await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`)) as Real;

/** A song of 199.6 seconds, which the bar rounds up, `t` seconds in. It followed three others by itself. */
function follows(t: number): void {
  start = 612.4;
  video.currentTime = start + t;
  video.duration = start + length;
}
const near = (a: number | null, b: number) => assert.ok(a !== null && Math.abs(a - b) < 1e-6, `${a} is not ${b}`);

beforeEach(() => {
  start = 0;
  advert = false;
  asked = player;
  length = 199.6;
  Object.assign(video, { currentTime: 0, duration: length });
  info = '0:00 / 3:20';
});

test('a song that follows by itself is read from its own start', () => {
  follows(3);
  near(songTime(), 3);
  near(readSong().t, 3);
});

test('a song you choose is too', () => {
  video.currentTime = 42;
  near(songTime(), 42);
});

test('going to a point in a song that followed by itself lands there, and inside it', () => {
  follows(3);
  seek(90);
  near(songTime(), 90);
  near(video.currentTime, 702.4);
  seek(-5);
  near(songTime(), 0);
  seek(900);
  near(songTime(), 200);
});

test('an advert keeps its own time', () => {
  follows(3);
  advert = true;
  video.currentTime = 7;
  near(songTime(), 7);
  seek(9);
  near(video.currentTime, 9);
});

test('with no player to ask, the video element is the clock', () => {
  asked = null;
  video.currentTime = 12;
  near(songTime(), 12);
  seek(30);
  near(video.currentTime, 30);
});

test('stopping at the end of a song waits for the end of that song', (t) => {
  follows(150);
  // The song after it is already on the stream.
  video.duration += 180;
  const timer = new SleepTimer(() => {});
  t.after(() => timer.set('off'));
  timer.set('track');
  near(timer.left(), 49_600);
  // Nothing is known about the next song until it has loaded.
  length = 0;
  assert.equal(timer.left(), null);
});

test('a volume chosen while the sleep timer fades is the one it fades from, and the one it leaves', (t) => {
  t.mock.timers.enable({ apis: ['setInterval', 'setTimeout', 'Date'] });
  const timer = new SleepTimer(() => {});
  t.after(() => Object.assign(video, { volume: 1, paused: false }));
  timer.set(15);
  // Six seconds before the end, halfway through the fade.
  t.mock.timers.tick(15 * 60_000 - 6000);
  const faded = video.volume;
  assert.ok(faded > 0 && faded < 1, `${faded}`);
  video.volume = 0.5;
  t.mock.timers.tick(250);
  assert.ok(video.volume > 0 && video.volume < 0.5, `${video.volume}`);
  t.mock.timers.tick(6000);
  // The volume comes back once the music has had a moment to stop.
  t.mock.timers.tick(400);
  assert.equal(video.volume, 0.5);
});

test('nothing else in Verglas reads the video element’s clock', () => {
  const dir = new URL('../src/content/', import.meta.url);
  const strays = readdirSync(dir, { recursive: true, encoding: 'utf8' })
    .filter((f) => f.endsWith('.ts') && f !== 'track.ts')
    .filter((f) => /\b(media\(\)|m|video)[!?]?\.(currentTime|duration)\b/.test(readFileSync(new URL(f, dir), 'utf8')));
  assert.deepEqual(strays, []);
});
