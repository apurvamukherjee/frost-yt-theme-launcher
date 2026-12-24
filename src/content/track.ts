import { parseTime, splitByline } from '../shared/art.ts';
import { totalFromTimeInfo } from '../shared/lyrics.ts';
import { ART_ATTR, ASK_ART } from '../shared/queue-art.ts';

export interface Track {
  key: string;
  title: string;
  artist: string;
  album: string;
  /** Artwork URL as YouTube Music serves it in the player bar (small). */
  art: string | null;
  /** An advert is playing, so there's nothing to look up, count or announce. */
  ad: boolean;
}

export interface QueueEntry {
  title: string;
  artist: string;
  art: string | null;
  /** Seconds; 0 when the row doesn't say. */
  duration: number;
  el: HTMLElement;
}

const text = (el: Element | null | undefined) => (el?.textContent ?? '').replace(/\s+/g, ' ').trim();

/** An advert is showing in the player. */
export const isAd = (): boolean => !!document.querySelector('.html5-video-player.ad-showing');

/** Read the current track from the player bar. Returns null when nothing is loaded. */
export function readTrack(): Track | null {
  const bar = document.querySelector('ytmusic-player-bar');
  if (!bar) return null;
  const title = text(bar.querySelector('.content-info-wrapper .title, .title'));
  const img = bar.querySelector<HTMLImageElement>('.thumbnail-image-wrapper img, img.image');
  const art = img?.src && img.src.startsWith('http') ? img.src : null;
  if (!title && !art) return null;
  const { artist, album } = splitByline(text(bar.querySelector('.content-info-wrapper .byline, .byline')));
  const ad = isAd();
  return { key: `${title}\u0000${art ?? ''}${ad ? '\u0000ad' : ''}`, title, artist, album, art, ad };
}

/** The visible queue ("Up next"), skipping the hidden counterpart rows YouTube Music keeps for video mode. */
export function readQueue(): { items: QueueEntry[]; current: number } {
  // Answered before this returns: events pass between the two worlds at once.
  document.dispatchEvent(new CustomEvent(ASK_ART));
  const all = document.querySelectorAll<HTMLElement>('ytmusic-player-queue ytmusic-player-queue-item');
  const items: QueueEntry[] = [];
  let current = -1;
  for (const el of all) {
    if (el.closest('#counterpart-renderer')) continue;
    const art = el.getAttribute(ART_ATTR) ?? el.querySelector('img')?.src;
    items.push({
      title: text(el.querySelector('.song-title')),
      artist: splitByline(text(el.querySelector('.byline'))).artist,
      art: art?.startsWith('http') ? art : null,
      duration: parseTime(text(el.querySelector('.duration'))),
      el,
    });
    if (current < 0 && el.hasAttribute('selected')) current = items.length - 1;
  }
  return { items, current };
}

/** Play the song in a queue row, the way clicking its cover does. */
export function playEntry(q: QueueEntry): void {
  (q.el.querySelector<HTMLElement>('ytmusic-play-button-renderer') ?? q.el).click();
}

/** Long enough for YouTube Music to finish filling in the title, artist and cover together. */
const SETTLE_MS = 40;

/**
 * Calls back whenever anything in the player bar changes, and once at the start. It listens
 * rather than polls, so a new song shows at once even in a background tab, where timers are slowed.
 */
export function watchBar(onChange: () => void): void {
  let bar: Element | null = null;
  let timer = 0;
  const run = () => {
    timer = 0;
    onChange();
  };
  const soon = () => {
    timer ||= window.setTimeout(run, SETTLE_MS);
  };
  const seen = new MutationObserver(soon);
  const attach = () => {
    const found = document.querySelector('ytmusic-player-bar');
    if (found === bar) return;
    bar = found;
    seen.disconnect();
    if (!found) return;
    seen.observe(found, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['src', 'like-status'] });
    onChange();
  };
  attach();
  // The bar arrives after the page does, and could be rebuilt; this only looks for it.
  window.setInterval(attach, 1000);
  // Adverts swap the video without always touching the bar.
  for (const e of ['loadedmetadata', 'emptied']) document.addEventListener(e, soon, true);
}

export function media(): HTMLVideoElement | null {
  return document.querySelector<HTMLVideoElement>('video.html5-main-video, video');
}

/** Click one of YouTube Music's own transport buttons. */
export function press(which: 'play' | 'prev' | 'next'): void {
  const sel = { play: '#play-pause-button', prev: '.previous-button', next: '.next-button' }[which];
  document.querySelector<HTMLElement>(`ytmusic-player-bar ${sel}`)?.click();
}

function likeHost(): Element | null {
  return document.querySelector('ytmusic-player-bar ytmusic-like-button-renderer');
}

/** True/false for liked or not, null when the bar has no like button (nothing loaded, or an ad). */
export function likeState(): boolean | null {
  const host = likeHost();
  if (!host) return null;
  return host.getAttribute('like-status') === 'LIKE';
}

export function like(): void {
  likeHost()?.querySelector<HTMLElement>('#button-shape-like button, #button-shape-like, .like')?.click();
}

export function seek(to: number): void {
  const m = media();
  if (!m || !Number.isFinite(m.duration)) return;
  m.currentTime = Math.min(Math.max(0, to), m.duration);
}

/** Length of the song playing in seconds. The bar's readout changes with the song; the video element can lag a beat. */
export function songLength(): number {
  const fromBar = totalFromTimeInfo(text(document.querySelector('ytmusic-player-bar .time-info')));
  if (fromBar) return fromBar;
  const m = media();
  return m && Number.isFinite(m.duration) ? m.duration : 0;
}

export function isPlaying(): boolean {
  const m = media();
  return !!m && !m.paused && !m.ended;
}
