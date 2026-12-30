import { h } from '../content/dom.ts';
import { ART_HOSTS, artAtSize } from '../shared/art.ts';
import { coverAt, PHOTO_KEY, WALL_FEWEST, type SourceId } from '../shared/home.ts';
import { PLAYS_KEY, parsePlays } from '../shared/replay.ts';
import { NOW_KEY, type NowPlaying } from '../shared/settings.ts';
import type { Picture } from './pane.ts';
import { paintSky } from './sky.ts';

const SQUARE = 768;
const COVER = 1200;
const PHOTO = 2560;
/** How many different covers hang on the album wall, at most. */
const WALL_MOST = 28;

function paper(w: number, h_: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = h('canvas', { width: w, height: h_ });
  const g = c.getContext('2d', { willReadFrequently: w < 100 });
  if (!g) throw new Error('No 2D context');
  return [c, g];
}

/** The sizes the pane needs, from one picture. */
function cut(full: HTMLCanvasElement): Picture {
  const side = Math.min(full.width, full.height);
  const crop = (size: number) => {
    const [c, g] = paper(size, size);
    g.drawImage(full, (full.width - side) / 2, (full.height - side) / 2, side, side, 0, 0, size, size);
    return [c, g] as const;
  };
  return { full, square: crop(SQUARE)[0], pixels: crop(40)[1].getImageData(0, 0, 40, 40).data };
}

async function toCanvas(blob: Blob, most: number): Promise<HTMLCanvasElement> {
  const img = await createImageBitmap(blob);
  const s = Math.min(1, most / Math.max(img.width, img.height));
  const [c, g] = paper(Math.round(img.width * s), Math.round(img.height * s));
  g.imageSmoothingQuality = 'high';
  g.drawImage(img, 0, 0, c.width, c.height);
  img.close();
  return c;
}

/** The cover of the song playing, or of the last one heard. */
export async function lastCover(): Promise<string | null> {
  const got = await chrome.storage.local.get([NOW_KEY, PLAYS_KEY]);
  const art = (got[NOW_KEY] as NowPlaying | undefined)?.art ?? parsePlays(got[PLAYS_KEY]).filter((p) => p.art).at(-1)?.art;
  return art && ART_HOSTS.test(art) ? art : null;
}

/** Covers never change under one address, so one that's been seen is taken from the browser's own store, with no wait. */
async function fetchCover(url: string, size: number): Promise<HTMLCanvasElement | null> {
  try {
    const res = await fetch(artAtSize(url, size), { credentials: 'omit', cache: 'force-cache' });
    return res.ok ? await toCanvas(await res.blob(), size) : null;
  } catch (err: unknown) {
    console.warn('Verglas: could not load a cover', err);
    return null;
  }
}

/** The covers heard lately, newest first, once each. */
export async function wallCovers(): Promise<string[]> {
  const plays = parsePlays((await chrome.storage.local.get(PLAYS_KEY))[PLAYS_KEY]);
  return [...new Set(plays.reverse().flatMap((p) => (p.art && ART_HOSTS.test(p.art) ? [p.art] : [])))].slice(0, WALL_MOST);
}

/** A wall of covers, hung at a slant and running off every edge. */
async function wall(urls: readonly string[]): Promise<Picture | null> {
  const covers = (await Promise.all(urls.map((u) => fetchCover(u, 400)))).filter((c) => c !== null);
  if (covers.length < WALL_FEWEST) return null;
  const [c, g] = paper(2200, 1375);
  const [side, gap] = [300, 18];
  g.fillStyle = '#0b0c10';
  g.fillRect(0, 0, c.width, c.height);
  g.translate(c.width / 2, c.height / 2);
  g.rotate(-0.14);
  g.imageSmoothingQuality = 'high';
  const [columns, rows] = [5, 4];
  for (let row = -rows; row <= rows; row++) {
    for (let col = -columns; col <= columns; col++) {
      const cover = covers[coverAt(row, col, covers.length)];
      const [x, y] = [(col + (row % 2 ? 0.5 : 0)) * (side + gap) - side / 2, row * (side + gap) - side / 2];
      const edge = Math.min(cover.width, cover.height);
      g.save();
      g.beginPath();
      g.roundRect(x, y, side, side, 20);
      g.clip();
      g.drawImage(cover, (cover.width - edge) / 2, (cover.height - edge) / 2, edge, edge, x, y, side, side);
      g.restore();
    }
  }
  return cut(c);
}

export function sky(): Picture {
  const [c, g] = paper(1600, 1000);
  paintSky(g, c.width, c.height, new Date());
  return cut(c);
}

/** The wallpaper asked for, or null when it's a picture that can't be had right now. With nothing to show yet, it's the sky. */
export async function loadPicture(source: SourceId, size = COVER): Promise<Picture | null> {
  if (source === 'photo') {
    const saved: unknown = (await chrome.storage.local.get(PHOTO_KEY))[PHOTO_KEY];
    if (typeof saved === 'string' && saved.startsWith('data:image/')) return cut(await toCanvas(await (await fetch(saved)).blob(), PHOTO));
  }
  if (source === 'albums') {
    const urls = await wallCovers();
    if (urls.length >= WALL_FEWEST) return wall(urls);
  }
  if (source === 'song' || source === 'albums') {
    const art = await lastCover();
    const cover = art && (await fetchCover(art, size));
    if (art) return cover ? cut(cover) : null;
  }
  return sky();
}

/** Keep a photo for the wallpaper, no larger than a screen needs. */
export async function savePhoto(file: Blob): Promise<void> {
  const c = await toCanvas(file, PHOTO);
  await chrome.storage.local.set({ [PHOTO_KEY]: c.toDataURL('image/jpeg', 0.88) });
}
