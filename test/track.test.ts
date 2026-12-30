import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

/* The player bar and the queue, as far as Verglas reads them. An image with no address of its own gives the page's, as in a browser. */
const PAGE = 'https://music.youtube.com/watch?v=abc';
const COVER = 'https://lh3.googleusercontent.com/one=w60-h60-l90-rj';
const picture = (src: string | null) => ({ src: src === null ? '' : src || PAGE, getAttribute: (name: string) => (name === 'src' ? src : null) });
let bar: string | null = COVER;
let advert = false;
let rows: { title: string; src: string | null; told?: string }[] = [];

const el = (parts: Record<string, unknown>, attributes: Record<string, string> = {}) => ({
  querySelector: (sel: string) => Object.entries(parts).find(([k]) => sel.includes(k))?.[1] ?? null,
  getAttribute: (name: string) => Object.entries(attributes).find(([k]) => name.includes(k))?.[1] ?? null,
  hasAttribute: () => false,
  closest: () => null,
});
class Page extends EventTarget {
  querySelector(sel: string): unknown {
    if (sel.includes('ad-showing')) return advert ? {} : null;
    return sel === 'ytmusic-player-bar' ? el({ title: { textContent: 'Amber Road' }, byline: { textContent: 'The Testers • Roads • 2021' }, img: picture(bar) }) : null;
  }
  querySelectorAll(): unknown[] {
    return rows.map((r) => el({ 'song-title': { textContent: r.title }, img: picture(r.src) }, r.told ? { art: r.told } : {}));
  }
}
Object.assign(globalThis, { document: new Page(), window: globalThis });

const { outputFiles } = await build({ entryPoints: [fileURLToPath(new URL('../src/content/track.ts', import.meta.url))], bundle: true, format: 'esm', write: false });
const { readTrack, readQueue } = (await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`)) as typeof import('../src/content/track.ts');

beforeEach(() => {
  bar = COVER;
  advert = false;
  rows = [];
});

test('the bar gives the song and its cover', () => {
  assert.deepEqual(readTrack(), { key: `Amber Road\u0000${COVER}`, title: 'Amber Road', artist: 'The Testers', album: 'Roads', art: COVER, ad: false });
});

test('while the bar has no cover yet, the page is not taken for one', () => {
  for (const none of ['', null]) {
    bar = none;
    assert.equal(readTrack()!.art, null);
  }
});

test('nor is it in the queue, where the cover YouTube Music has in mind comes first', () => {
  rows = [{ title: 'One', src: COVER }, { title: 'Two', src: '' }, { title: 'Three', src: '', told: `${COVER}-three` }, { title: 'Four', src: null }];
  assert.deepEqual(readQueue().items.map((q) => q.art), [COVER, null, `${COVER}-three`, null]);
});
