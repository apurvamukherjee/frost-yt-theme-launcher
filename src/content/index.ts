import { artAtSize } from '../shared/art.ts';
import type { Seeds } from '../shared/color.ts';
import { MSG, parseControl, type Control, type PlayerState } from '../shared/player.ts';
import { DEFAULTS, loadSettings, NOW_KEY, sanitize, SETTINGS_KEY, type Settings } from '../shared/settings.ts';
import { formatLeft } from '../shared/sleep.ts';
import { coverPalette, paletteToCss, resolveMode, staticPalette, themeById, type Palette } from '../shared/themes.ts';
import { Caption, watchPeek } from './dock-extras.ts';
import { cssUrl, h, icon, ICONS, isTypingTarget } from './dom.ts';
import { LyricsStore, LyricsView } from './lyrics.ts';
import { MiniPlayer } from './mini.ts';
import { Recorder } from './replay.ts';
import { Room } from './room.ts';
import { SleepTimer } from './sleep.ts';
import { Tilt } from './tilt.ts';
import { isPlaying, like, likeState, media, press, seek, watchTrack, type Track } from './track.ts';

const root = document.documentElement;
const tilt = new Tilt();
const lyrics = new LyricsStore();
const room = new Room(lyrics);
const mini = new MiniPlayer(lyrics);
const sleep = new SleepTimer(() => renderSleepChip());
const recorder = new Recorder();
const caption = new Caption(lyrics, () => (room.isOpen ? room.setLyricsMode(true) : room.open('lyrics')));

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
  root.classList.toggle('frost-lyrics-on', s.enabled && s.lyrics);
  tilt.setEnabled(s.enabled && s.covers !== 'flat');
  room.setCovers(s.covers);
  room.setLyricsEnabled(s.enabled && s.lyrics);
  room.setVisualizer(s.enabled && s.visualizer);
  caption.setEnabled(s.enabled && s.lyrics);
  recorder.setEnabled(s.enabled && s.replay);
  lyrics.setEnabled(s.enabled && s.lyrics);
  if (!s.enabled && mini.isOpen) mini.close();
  syncLyricsTab();
}

const systemDark = window.matchMedia('(prefers-color-scheme: dark)');
systemDark.addEventListener('change', () => settings.appearance === 'auto' && applyPalette());

function applyPalette(): void {
  const theme = themeById(settings.theme);
  const mode = resolveMode(settings.appearance, systemDark.matches);
  root.classList.toggle('frost-light', settings.enabled && mode === 'light');
  palette = theme.id === 'cover' && seeds ? coverPalette(seeds, settings.accent, mode) : staticPalette(theme, settings.accent, mode);
  const vars = paletteToCss(palette);
  for (const [k, v] of Object.entries(vars)) root.style.setProperty(k, v);
  mini.paint(vars);
  publishNow();
}

function publishNow(): void {
  void chrome.storage.local
    .set({ [NOW_KEY]: { title: track?.title ?? '', artist: track?.artist ?? '', art: track?.art ?? null, palette } })
    .catch((err: unknown) => console.warn('Frost: could not share what is playing with the popup', err));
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
      const res = (await chrome.runtime.sendMessage({ type: MSG.seeds, url })) as { seeds?: Seeds } | undefined;
      s = res?.seeds;
    } catch (err: unknown) {
      console.warn('Frost: could not read the cover colours', err);
    }
    if (!s) return;
    seedCache.set(url, s);
    if (seedCache.size > 60) seedCache.delete(seedCache.keys().next().value!);
  }
  if (track?.art !== art) return;
  seeds = s;
  applyPalette();
}

/* ---- Frost's buttons in the player bar ---- */

const sleepChip = h('button', { class: 'frost-sleep-chip', type: 'button', hidden: true }, icon(ICONS.moon), h('span'));
sleepChip.addEventListener('click', (e) => {
  e.stopPropagation();
  sleep.set('off');
});

function renderSleepChip(): void {
  const left = sleep.left();
  const on = sleep.state.mode !== 'off';
  sleepChip.hidden = !on;
  if (!on) return;
  const label = sleep.state.mode === 'track' ? 'End of song' : left === null ? '' : formatLeft(left);
  sleepChip.querySelector('span')!.textContent = label;
  const what = sleep.state.mode === 'track' ? 'Pausing when this song ends.' : `Pausing in ${label}.`;
  sleepChip.title = `Sleep timer: ${what} Click to cancel.`;
  sleepChip.setAttribute('aria-label', `Sleep timer on. ${what} Cancel`);
}
window.setInterval(() => sleep.state.mode === 'timer' && renderSleepChip(), 15_000);

function dockButton(cls: string, label: string, path: string, run: () => void): HTMLButtonElement {
  const b = h('button', { class: `frost-dock-btn ${cls}`, type: 'button', title: label, 'aria-label': label }, icon(path));
  b.addEventListener('click', (e) => {
    e.stopPropagation();
    run();
  });
  return b;
}

function ensureDockButtons(): void {
  const host = document.querySelector('ytmusic-player-bar .right-controls-buttons');
  if (!host || host.querySelector('.frost-room-btn')) return;
  host.append(
    sleepChip,
    dockButton('frost-lyrics-btn', 'Lyrics', ICONS.lyrics, () => (room.isOpen ? room.setLyricsMode(true) : room.open('lyrics'))),
    ...(MiniPlayer.supported ? [dockButton('frost-mini-btn', 'Mini player (⌥⇧M)', ICONS.mini, () => toggleMini())] : []),
    dockButton('frost-room-btn', 'Listening Room (⌥⇧L)', ICONS.room, () => room.toggle()),
  );
}

function toggleMini(): void {
  if (!settings.enabled) return;
  mini.toggle().catch((err: unknown) => console.warn('Frost: the mini player could not open', err));
}

/* ---- Synced lyrics inside YouTube Music's own Lyrics tab ---- */

let tabView: LyricsView | null = null;

/**
 * Frost's lyrics take over the Lyrics tab only once it has words to show; while
 * loading, or when LRCLIB has nothing, YouTube Music's own (Premium) lyrics stay.
 */
function syncLyricsTab(): void {
  const tab = document.querySelector<HTMLElement>('ytmusic-player-page #tab-renderer[page-type="MUSIC_PAGE_TYPE_TRACK_LYRICS"]');
  const kind = lyrics.state.kind;
  const want = !!tab && settings.enabled && settings.lyrics && (kind === 'synced' || kind === 'plain');
  for (const el of document.querySelectorAll('.frost-lyrics-host')) if (el !== tab || !want) el.classList.remove('frost-lyrics-host');
  if (!want) {
    tabView?.el.remove();
    return;
  }
  tabView ??= new LyricsView(lyrics);
  tab.classList.add('frost-lyrics-host');
  if (tabView.el.parentElement !== tab) {
    tab.prepend(tabView.el);
    requestAnimationFrame(() => tabView?.refresh());
  }
}
lyrics.subscribe(() => syncLyricsTab());

/* ---- A notification for each new song while you're elsewhere ---- */

let lastNotified = '';
function maybeNotify(t: Track | null): void {
  // Wait for the cover: the bar shows the title a moment before its art.
  if (!settings.enabled || !settings.notify || !t?.title || !t.art) return;
  const key = `${t.title}\u0000${t.artist}`;
  if (key === lastNotified) return;
  lastNotified = key;
  // The mini player takes focus from the page while YouTube Music is still in front of you.
  if (mini.isOpen || (!document.hidden && document.hasFocus())) return;
  chrome.runtime
    .sendMessage({ type: MSG.notify, notice: { title: t.title, artist: t.artist, art: artAtSize(t.art, 160) } })
    .catch((err: unknown) => console.warn('Frost: could not send the song notification', err));
}

/* ---- Remote control: the popup and keyboard shortcuts ---- */

function run(c: Control): void {
  switch (c.do) {
    case 'toggle':
      return press('play');
    case 'prev':
      return press('prev');
    case 'next':
      return press('next');
    case 'like':
      return like();
    case 'seek':
      return seek(c.to);
    case 'sleep':
      return sleep.set(c.choice);
  }
}

function playerState(): PlayerState {
  const m = media();
  return {
    title: track?.title ?? '',
    artist: track?.artist ?? '',
    art: track?.art ?? null,
    playing: isPlaying(),
    time: m?.currentTime ?? 0,
    duration: m && Number.isFinite(m.duration) ? m.duration : 0,
    liked: track ? likeState() : null,
    sleep: sleep.state,
    sleepLeft: sleep.left(),
  };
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

/** The Lyrics tab swaps in and out as you change tabs; follow it without waiting for the next poll. */
function watchLyricsTab(): void {
  const tab = document.querySelector('ytmusic-player-page #tab-renderer');
  if (!tab) return void window.setTimeout(watchLyricsTab, 1000);
  new MutationObserver(() => syncLyricsTab()).observe(tab, { attributes: true, attributeFilter: ['page-type'] });
}

/* ---- Boot ---- */

async function boot(): Promise<void> {
  settings = await loadSettings().catch((err: unknown) => {
    console.warn('Frost: could not load settings, using defaults', err);
    return { ...DEFAULTS };
  });
  applyClasses();
  applyPalette();

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'sync' || !changes[SETTINGS_KEY]) return;
    settings = sanitize(changes[SETTINGS_KEY].newValue);
    applyClasses();
    applyPalette();
    if (!settings.enabled && room.isOpen) room.close();
  });

  chrome.runtime.onMessage.addListener((msg: { type?: string; control?: unknown }, sender, reply) => {
    if (sender.id !== chrome.runtime.id) return;
    if (msg?.type === MSG.room) {
      if (settings.enabled) room.toggle();
      reply({ ok: settings.enabled });
    } else if (msg?.type === MSG.state) {
      reply(playerState());
    } else if (msg?.type === MSG.control) {
      const c = parseControl(msg.control);
      if (c) run(c);
      // YouTube Music updates its buttons a beat after the click.
      window.setTimeout(() => reply({ ok: !!c, state: playerState() }), 150);
      return true;
    }
  });

  document.addEventListener(
    'keydown',
    (e) => {
      if (!settings.enabled || isTypingTarget(e.target)) return;
      if (e.altKey && e.shiftKey && !e.metaKey && !e.ctrlKey && e.code === 'KeyM' && MiniPlayer.supported) {
        e.preventDefault();
        e.stopPropagation();
        toggleMini();
      }
    },
    true,
  );

  const start = () => {
    document.body.prepend(backdrop);
    document.body.append(caption.el);
    watchPeek(() => settings.enabled);
    watchPage();
    watchTrack((t) => {
      track = t;
      setBackdrop(t?.art ?? null);
      room.update(t);
      mini.update(t);
      lyrics.setTrack(t);
      maybeNotify(t);
      recorder.setTrack(t);
      void loadSeeds(t?.art ?? null);
      publishNow();
    });
    window.setInterval(() => {
      ensureDockButtons();
      syncLyricsTab();
    }, 1500);
    ensureDockButtons();
    watchLyricsTab();
  };
  if (document.body) start();
  else document.addEventListener('DOMContentLoaded', start, { once: true });
}

void boot();
