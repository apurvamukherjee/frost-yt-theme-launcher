import { ART_ATTR, ASK_ART } from '../shared/queue-art.ts';
import { ASK_TIME, SEEK_TO, TELL_TIME } from '../shared/song-clock.ts';

/* The one piece of Frost that runs in YouTube Music's own world, for the two things that can't be seen from an extension's. */

/**
 * A queue row only loads its picture once it's scrolled into view, but the data behind the row has the address all along.
 * This copies that address onto the row when asked.
 */
interface QueueRow extends Element {
  data?: { thumbnail?: { thumbnails?: { url?: unknown }[] } };
}

document.addEventListener(ASK_ART, () => {
  for (const row of document.querySelectorAll<QueueRow>('ytmusic-player-queue-item')) {
    const url = row.data?.thumbnail?.thumbnails?.at(-1)?.url;
    if (typeof url === 'string' && row.getAttribute(ART_ATTR) !== url) row.setAttribute(ART_ATTR, url);
  }
});

interface Player extends Element {
  getCurrentTime?: () => unknown;
  getDuration?: () => unknown;
  seekTo?: (seconds: number, allowSeekAhead: boolean) => void;
}

/**
 * Where the song is. When one song follows another by itself, YouTube can add it to the end of the stream that's playing, and
 * the video element's clock counts straight on from the song before. Only YouTube's player knows where on that clock each song
 * starts, so it's asked for the time, and told where to go.
 */
const player = (): Player | null => document.querySelector<Player>('#movie_player:not(.ad-showing)');

document.addEventListener(ASK_TIME, () => {
  const p = player();
  const told = [p?.getCurrentTime?.(), p?.getDuration?.()];
  if (told.every(Number.isFinite)) document.dispatchEvent(new CustomEvent(TELL_TIME, { detail: told }));
});

document.addEventListener(SEEK_TO, (e) => {
  const p = player();
  const to: unknown = (e as CustomEvent).detail;
  if (typeof p?.seekTo !== 'function' || typeof to !== 'number') return;
  p.seekTo(to, true);
  // How the asker knows it's been done.
  e.preventDefault();
});
