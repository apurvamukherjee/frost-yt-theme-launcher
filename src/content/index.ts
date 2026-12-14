import { artAtSize } from '../shared/art.ts';
import type { Seeds } from '../shared/color.ts';
import { DEFAULTS, loadSettings, NOW_KEY, sanitize, SETTINGS_KEY, type Settings } from '../shared/settings.ts';
import { coverPalette, paletteToCss, staticPalette, themeById, type Palette } from '../shared/themes.ts';
import { cssUrl, h, icon, ICONS } from './dom.ts';
import { Room } from './room.ts';
import { Tilt } from './tilt.ts';
import { watchTrack, type Track } from './track.ts';
import { Visualizer } from './viz.ts';

const root = document.documentElement;
const viz = new Visualizer();
const tilt = new Tilt();
const room = new Room(viz);

let settings: Settings = { ...DEFAULTS };
let track: Track | null = null;
let seeds: Seeds | null = null;
let palette: Palette = staticPalette(themeById('nocturne'), 'theme');

const CLASS_PREFIXES = ['frost-glass-', 'frost-covers-', 'frost-type-', 'frost-theme-'];

function applyClasses(): void {
  const s = settings;
  const keep = [...root.classList].filter((c) => !CLASS_PREFIXES.some((p) => c.startsWith(p)));
  root.className = keep.join(' ');
  root.classList.toggle('frost-on', s.enabled);
  root.classList.toggle('frost-backdrop', s.enabled && s.backdrop);
  root.classList.toggle('frost-motion', s.enabled && s.motion);
  root.classList.toggle('frost-hide-upsell', s.enabled && s.hideUpsell);
  if (s.enabled) {
    root.classList.add(`frost-glass-${s.glass}`, `frost-covers-${s.covers}`, `frost-type-${s.type}`, `frost-theme-${s.theme}`);
  }
  root.style.setProperty('--frost-bd-strength', (0.15 + (s.backdropStrength / 100) * 0.7).toFixed(2));
  tilt.setEnabled(s.enabled && s.covers !== 'flat');
  viz.setEnabled(s.enabled && s.visualizer);
  room.setCovers(s.covers);
}

function applyPalette(): void {
  const theme = themeById(settings.theme);
  palette = theme.id === 'cover' && seeds ? coverPalette(seeds, settings.accent) : staticPalette(theme, settings.accent);
  for (const [k, v] of Object.entries(paletteToCss(palette))) root.style.setProperty(k, v);
  viz.setAccent(palette.accent);
  publishNow();
}

function publishNow(): void {
  void chrome.storage.local
    .set({ [NOW_KEY]: { title: track?.title ?? '', artist: track?.artist ?? '', art: track?.art ?? null, palette } })
    .catch(() => undefined);
}

/* ---- Backdrop: two layers that cross-fade between covers ---- */

const backdrop = h('div', { id: 'frost-backdrop', 'aria-hidden': 'true' }, h('div', { class: 'frost-bd-layer' }), h('div', { class: 'frost-bd-layer' }));
let shownLayer = 0;
let backdropArt: string | null = null;

function setBackdrop(art: string | null): void {
  if (art === backdropArt) return;
  backdropArt = art;
  const layers = backdrop.querySelectorAll<HTMLElement>('.frost-bd-layer');
  const next = layers[1 - shownLayer];
  const prev = layers[shownLayer];
  if (!art) {
    prev.classList.remove('is-shown');
    return;
  }
  const url = artAtSize(art, 226);
  const img = new Image();
  img.onload = img.onerror = () => {
    if (backdropArt !== art) return;
    next.style.backgroundImage = cssUrl(url);
    next.classList.add('is-shown');
    prev.classList.remove('is-shown');
    shownLayer = 1 - shownLayer;
  };
  img.src = url;
}

/* ---- Cover colours, worked out by the service worker (it can read cross-origin pixels) ---- */

const seedCache = new Map<string, Seeds>();
async function loadSeeds(art: string | null): Promise<void> {
  if (!art) return;
  const url = artAtSize(art, 120);
  let s = seedCache.get(url);
  if (!s) {
    try {
      const res = (await chrome.runtime.sendMessage({ type: 'frost:seeds', url })) as { seeds?: Seeds } | undefined;
      s = res?.seeds;
    } catch {
      s = undefined;
    }
    if (!s) return;
    seedCache.set(url, s);
    if (seedCache.size > 60) seedCache.delete(seedCache.keys().next().value!);
  }
  if (track?.art !== art) return;
  seeds = s;
  applyPalette();
}

/* ---- Listening Room button in the player bar ---- */

function ensureRoomButton(): void {
  const host = document.querySelector('ytmusic-player-bar .right-controls-buttons');
  if (!host || host.querySelector('.frost-room-btn')) return;
  const b = h('button', { class: 'frost-room-btn', type: 'button', title: 'Listening Room (⌥⇧L)', 'aria-label': 'Open Listening Room' }, icon(ICONS.room));
  b.addEventListener('click', (e) => {
    e.stopPropagation();
    room.toggle();
  });
  host.prepend(b);
}

/* ---- Player page open/closed ---- */

function watchPage(): void {
  const sync = () => {
    const layout = document.querySelector('ytmusic-app-layout');
    root.classList.toggle('frost-page-open', !!layout?.hasAttribute('player-page-open'));
  };
  const layout = document.querySelector('ytmusic-app-layout');
  if (!layout) return void window.setTimeout(watchPage, 500);
  new MutationObserver(sync).observe(layout, { attributes: true, attributeFilter: ['player-page-open'] });
  sync();
}

/* ---- Boot ---- */

async function boot(): Promise<void> {
  settings = await loadSettings().catch(() => ({ ...DEFAULTS }));
  applyClasses();
  applyPalette();

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'sync' || !changes[SETTINGS_KEY]) return;
    settings = sanitize(changes[SETTINGS_KEY].newValue);
    applyClasses();
    applyPalette();
    if (!settings.enabled && room.isOpen) room.close();
  });

  chrome.runtime.onMessage.addListener((msg: { type?: string }, _sender, reply) => {
    if (msg?.type === 'frost:room') {
      if (settings.enabled) room.toggle();
      reply({ ok: settings.enabled });
    }
  });

  const start = () => {
    document.body.prepend(backdrop);
    viz.mount();
    watchPage();
    watchTrack((t) => {
      track = t;
      setBackdrop(t?.art ?? null);
      room.update(t);
      void loadSeeds(t?.art ?? null);
      publishNow();
    });
    window.setInterval(ensureRoomButton, 1500);
    ensureRoomButton();
  };
  if (document.body) start();
  else document.addEventListener('DOMContentLoaded', start, { once: true });
}

void boot();
