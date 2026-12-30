import { h } from '../content/dom.ts';
import { ART_HOSTS, artAtSize } from '../shared/art.ts';
import { PHOTO_KEY, type SourceId } from '../shared/home.ts';
import { PLAYS_KEY, parsePlays } from '../shared/replay.ts';
import { NOW_KEY, type NowPlaying } from '../shared/settings.ts';
import type { Picture } from './pane.ts';
import { paintSky } from './sky.ts';

const SQUARE = 768;
const COVER = 1200;
const PHOTO = 2560;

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

function sky(): Picture {
  const [c, g] = paper(1600, 1000);
  paintSky(g, c.width, c.height, new Date());
  return cut(c);
}

/** The wallpaper asked for, or the sky when there's no cover or photo to show. */
export async function loadPicture(source: SourceId): Promise<Picture> {
  if (source === 'photo') {
    const saved: unknown = (await chrome.storage.local.get(PHOTO_KEY))[PHOTO_KEY];
    if (typeof saved === 'string' && saved.startsWith('data:image/')) return cut(await toCanvas(await (await fetch(saved)).blob(), PHOTO));
  }
  if (source === 'song') {
    const art = await lastCover();
    if (art) {
      const res = await fetch(artAtSize(art, COVER), { credentials: 'omit' }).catch((err: unknown) => {
        console.warn('Verglas: could not load the cover, so the sky stands in', err);
        return null;
      });
      if (res?.ok) return cut(await toCanvas(await res.blob(), COVER));
    }
  }
  return sky();
}

/** Keep a photo for the wallpaper, no larger than a screen needs. */
export async function savePhoto(file: Blob): Promise<void> {
  const c = await toCanvas(file, PHOTO);
  await chrome.storage.local.set({ [PHOTO_KEY]: c.toDataURL('image/jpeg', 0.88) });
}
