import { splitByline } from '../shared/art.ts';
import { totalFromTimeInfo } from '../shared/lyrics.ts';

export interface Track {
  key: string;
  title: string;
  artist: string;
  album: string;
  /** Artwork URL as YouTube Music serves it in the player bar (small). */
  art: string | null;
}

export interface QueueEntry {
  title: string;
  artist: string;
  art: string | null;
  el: HTMLElement;
}

const text = (el: Element | null | undefined) => (el?.textContent ?? '').replace(/\s+/g, ' ').trim();

/** Read the current track from the player bar. Returns null when nothing is loaded. */
export function readTrack(): Track | null {
  const bar = document.querySelector('ytmusic-player-bar');
  if (!bar) return null;
  const title = text(bar.querySelector('.content-info-wrapper .title, .title'));
  const img = bar.querySelector<HTMLImageElement>('.thumbnail-image-wrapper img, img.image');
  const art = img?.src && img.src.startsWith('http') ? img.src : null;
  if (!title && !art) return null;
  const { artist, album } = splitByline(text(bar.querySelector('.content-info-wrapper .byline, .byline')));
  return { key: `${title}\u0000${art ?? ''}`, title, artist, album, art };
}

/** The visible queue ("Up next"), skipping the hidden counterpart rows YouTube Music keeps for video mode. */
export function readQueue(): { items: QueueEntry[]; current: number } {
  const all = document.querySelectorAll<HTMLElement>('ytmusic-player-queue ytmusic-player-queue-item');
  const items: QueueEntry[] = [];
  let current = -1;
  for (const el of all) {
    if (el.closest('#counterpart-renderer')) continue;
    const img = el.querySelector<HTMLImageElement>('img');
    items.push({
      title: text(el.querySelector('.song-title')),
      artist: text(el.querySelector('.byline')),
      art: img?.src && img.src.startsWith('http') ? img.src : null,
      el,
    });
    if (current < 0 && el.hasAttribute('selected')) current = items.length - 1;
  }
  return { items, current };
}

/** Polls the player bar (cheap, and survives YouTube Music re-rendering it). */
export function watchTrack(onChange: (t: Track | null) => void, intervalMs = 700): () => void {
  let lastKey: string | null | undefined;
  const tick = () => {
    const t = readTrack();
    const key = t?.key ?? null;
    if (key !== lastKey) {
      lastKey = key;
      onChange(t);
    }
  };
  tick();
  const id = window.setInterval(tick, intervalMs);
  return () => window.clearInterval(id);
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
