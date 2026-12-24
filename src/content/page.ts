import { ART_ATTR, ASK_ART } from '../shared/queue-art.ts';

/**
 * The one piece of Frost that runs in YouTube Music's own world. A queue row only loads its picture once
 * it's scrolled into view, and the data behind the row, which has the address all along, can't be seen
 * from an extension's world. This copies that address onto the row when asked, and touches nothing else.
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
