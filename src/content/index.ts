import { artAtSize } from '../shared/art.ts';
import type { Seeds } from '../shared/color.ts';
import { MSG, parseControl, type Control, type PlayerState } from '../shared/player.ts';
import { formatSpeed, stepSpeed } from '../shared/practice.ts';
import { LIBRARY_KEY } from '../shared/library.ts';
import { DEFAULTS, loadSettings, NOW_KEY, sanitize, saveSettings, SETTINGS_KEY, type Settings } from '../shared/settings.ts';
import { parseGlobals } from '../shared/shortcuts.ts';
import { formatLeft } from '../shared/sleep.ts';
import { chosenTheme, coverPalette, paletteToCss, resolveMode, staticPalette, themeById, type Palette } from '../shared/themes.ts';
import { Backdrop } from './backdrop.ts';
import { CommandBar } from './command-bar.ts';
import { altShift, buildCommands, isMac, searchFor } from './commands.ts';
import { Caption, watchPeek } from './dock-extras.ts';
import { h, icon, ICONS, isTypingTarget } from './dom.ts';
import { Hud } from './hud.ts';
import { LyricsStore, LyricsView, type Readings } from './lyrics.ts';
import { MiniPlayer } from './mini.ts';
import { Practice } from './practice.ts';
import { Recorder } from './replay.ts';
import { Room } from './room.ts';
import { ShortcutSheet } from './shortcut-sheet.ts';
import { SleepTimer } from './sleep.ts';
import { Tilt } from './tilt.ts';
import { isPlaying, like, likeState, press, readLibrary, readQueue, readTrack, seek, songLength, songTime, volume, watchBar, type Track } from './track.ts';
import { Wallpaper } from './visuals/wallpaper.ts';

const root = document.documentElement;
const tilt = new Tilt();
const hud = new Hud();
const backdrop = new Backdrop({ id: 'verglas-backdrop' });
const wallpaper = new Wallpaper();
backdrop.el.append(wallpaper.appHost);
const lyrics = new LyricsStore();
const practice = new Practice(() => room.practiceState());
const saveReadings = (r: Readings) => change({ ...r });
const shortcuts = new ShortcutSheet(
  async () => parseGlobals(((await tell({ type: MSG.keys }, 'list the shortcuts')) as { keys?: unknown } | undefined)?.keys),
  () => void tell({ type: MSG.editKeys }, 'open the shortcut settings'),
);
const room = new Room(lyrics, saveReadings, practice, wallpaper, () => shortcuts.open());
const mini = new MiniPlayer(lyrics);
const sleep = new SleepTimer(() => renderSleepChip());
const recorder = new Recorder();
const openRoom = (mode?: 'lyrics') => (mode && room.isOpen ? room.setLyricsMode(true) : room.open(mode));
const caption = new Caption(lyrics, () => openRoom('lyrics'));
const commands = new CommandBar(
  () =>
    buildCommands({
      settings,
      track,
      hud,
      speed: practice.speed,
      looping: practice.loop.a !== null,
      sleeping: sleep.state.mode !== 'off',
      change,
      openRoom,
      toggleMini: MiniPlayer.supported ? toggleMini : null,
      openShortcuts: () => shortcuts.open(),
      openReplay: () => void tell({ type: MSG.replay }, 'open Replay'),
      setSpeed,
      markLoop,
      setSleep: (c) => {
        sleep.set(c);
        hud.show(c === 'off' ? 'Sleep timer off' : c === 'track' ? 'Sleeping when this song ends' : `Sleeping in ${c} minutes`, { icon: ICONS.moon });
      },
    }),
  searchFor,
);

let settings: Settings = { ...DEFAULTS };
let track: Track | null = null;
let seeds: Seeds | null = null;
let palette: Palette = staticPalette(themeById('nocturne'), 'theme');

const CLASS_PREFIXES = ['verglas-glass-', 'verglas-covers-', 'verglas-type-', 'verglas-theme-', 'verglas-ly-size-'];

/** Change settings from the page. The popup and other tabs hear about it through storage, as this one does. */
function change(patch: Partial<Settings>): void {
  settings = sanitize({ ...settings, ...patch });
  applySettings();
  saveSettings(settings).catch((err: unknown) => {
    if (!retired()) console.warn('Verglas: could not save the setting', err);
  });
}

/* ---- Talking to the rest of the extension ---- */

let warnedRetired = false;
/**
 * True once Chrome has updated or reloaded Verglas under this page. The page keeps the old script, which
 * can still style things but can't save, fetch lyrics or read colours, so ask for a reload, once.
 */
function retired(): boolean {
  if (chrome.runtime?.id) return false;
  if (!warnedRetired) {
    warnedRetired = true;
    hud.show('Verglas was updated. Reload to use the new version.', { icon: ICONS.reload, action: { label: 'Reload', run: () => location.reload() } });
  }
  return true;
}

/** Send a message to the worker; undefined, with a note in the console, when it can't answer. */
async function tell(message: Record<string, unknown>, doing: string): Promise<unknown> {
  if (retired()) return undefined;
  try {
    return (await chrome.runtime.sendMessage(message)) as unknown;
  } catch (err: unknown) {
    if (!retired()) console.warn(`Verglas: could not ${doing}`, err);
    return undefined;
  }
}

function applyClasses(): void {
  const s = settings;
  const keep = [...root.classList].filter((c) => !CLASS_PREFIXES.some((p) => c.startsWith(p)));
  root.className = keep.join(' ');
  root.classList.toggle('verglas-on', s.enabled);
  root.classList.toggle('verglas-backdrop', s.enabled && s.backdrop);
  root.classList.toggle('verglas-motion', s.enabled && s.motion);
  root.classList.toggle('verglas-hide-upsell', s.enabled && s.hideUpsell);
  if (s.enabled) {
    root.classList.add(`verglas-glass-${s.glass}`, `verglas-covers-${s.covers}`, `verglas-type-${s.type}`, `verglas-theme-${s.theme}`, `verglas-ly-size-${s.lyricsSize}`);
  }
  root.style.setProperty('--verglas-bd-strength', (0.15 + (s.backdropStrength / 100) * 0.7).toFixed(2));
  root.classList.toggle('verglas-lyrics-on', s.enabled && s.lyrics);
  tilt.setEnabled(s.enabled && s.covers !== 'flat');
  room.setCovers(s.covers);
  room.setLyricsEnabled(s.enabled && s.lyrics);
  const visuals = s.enabled && s.visualizer;
  root.classList.toggle('verglas-viz-app', visuals && s.visualApp !== 'off');
  wallpaper.configure({ on: visuals, room: s.visualRoom, app: s.visualApp, reaction: s.visualReaction });
  caption.setEnabled(s.enabled && s.lyrics && s.caption);
  recorder.setEnabled(s.enabled && s.replay);
  lyrics.setEnabled(s.enabled && s.lyrics);
  if (s.englishLetters !== lyrics.readings.englishLetters || s.translate !== lyrics.readings.translate) lyrics.setReadings({ englishLetters: s.englishLetters, translate: s.translate });
  if (!s.enabled) {
    if (mini.isOpen) mini.close();
    if (room.isOpen) room.close();
    if (commands.isOpen) commands.close();
    if (shortcuts.isOpen) shortcuts.close();
    if (practice.speed !== 1) practice.setSpeed(1);
    if (practice.loop.a !== null) practice.clearLoop();
  }
  syncLyricsTab();
}

function applySettings(): void {
  applyClasses();
  applyPalette();
}

const systemDark = window.matchMedia('(prefers-color-scheme: dark)');
systemDark.addEventListener('change', () => settings.appearance === 'auto' && applyPalette());

function applyPalette(): void {
  const theme = chosenTheme(settings.theme, settings.custom);
  const mode = resolveMode(settings.appearance, systemDark.matches);
  root.classList.toggle('verglas-light', settings.enabled && mode === 'light');
  palette = theme.id === 'cover' && seeds ? coverPalette(seeds, settings.accent, mode) : staticPalette(theme, settings.accent, mode);
  // The Listening Room's and mini player's buttons are black and white in every theme.
  const [key, face] = mode === 'light' ? ['#000', '#fff'] : ['#fff', '#000'];
  const vars = { ...paletteToCss(palette), '--verglas-key': key, '--verglas-key-face': face };
  for (const [k, v] of Object.entries(vars)) root.style.setProperty(k, v);
  mini.paint(vars);
  publishNow();
}

function publishNow(): void {
  if (retired()) return;
  void chrome.storage.local
    .set({ [NOW_KEY]: { title: track?.title ?? '', artist: track?.artist ?? '', art: track?.art ?? null, palette } })
    .catch((err: unknown) => console.warn('Verglas: could not share what is playing with the popup', err));
}

/* ---- Cover colours, worked out by the service worker (it can read cross-origin pixels) ---- */

const seedCache = new Map<string, Seeds>();
async function loadSeeds(art: string | null): Promise<void> {
  if (!art) return;
  const url = artAtSize(art, 120);
  let s = seedCache.get(url);
  if (!s) {
    s = ((await tell({ type: MSG.seeds, url }, 'read the cover colours')) as { seeds?: Seeds } | undefined)?.seeds;
    if (!s) return;
    seedCache.set(url, s);
    if (seedCache.size > 60) seedCache.delete(seedCache.keys().next().value!);
  }
  if (track?.art !== art) return;
  seeds = s;
  applyPalette();
}

/* ---- Verglas's buttons in the player bar ---- */

const sleepChip = h('button', { class: 'verglas-chip', type: 'button', hidden: true }, icon(ICONS.moon), h('span'));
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
  const b = h('button', { class: `verglas-dock-btn ${cls}`, type: 'button', title: label, 'aria-label': label }, icon(path));
  b.addEventListener('click', (e) => {
    e.stopPropagation();
    run();
  });
  return b;
}

function ensureDockButtons(): void {
  const host = document.querySelector('ytmusic-player-bar .right-controls-buttons');
  if (!host || host.querySelector('.verglas-room-btn')) return;
  host.append(
    practice.loopChip,
    practice.speedChip,
    sleepChip,
    dockButton('verglas-lyrics-btn', 'Lyrics', ICONS.lyrics, () => openRoom('lyrics')),
    ...(MiniPlayer.supported ? [dockButton('verglas-mini-btn', `Mini player (${altShift('M')})`, ICONS.mini, () => toggleMini())] : []),
    dockButton('verglas-room-btn', `Listening Room (${altShift('L')})`, ICONS.room, () => room.toggle()),
  );
  document.querySelector('ytmusic-player-bar')?.append(practice.marks);
}

function setSpeed(rate: number): void {
  practice.setSpeed(rate);
  hud.show(rate === 1 ? 'Normal speed' : `Speed ${formatSpeed(rate)}`, { icon: ICONS.speed });
}

function markLoop(): void {
  if (!track || track.ad) return;
  practice.mark();
  const { a, b } = practice.loop;
  hud.show(a === null ? 'Section off' : b === null ? `Section starts here. Press ${altShift('R')} at its end.` : 'Repeating this section', { icon: ICONS.loop });
}

function toggleMini(): void {
  if (!settings.enabled) return;
  mini.toggle().catch((err: unknown) => console.warn('Verglas: the mini player could not open', err));
}

/* ---- Synced lyrics inside YouTube Music's own Lyrics tab ---- */

let tabView: LyricsView | null = null;

/**
 * Verglas's lyrics take over the Lyrics tab only once it has words to show; while
 * loading, or when LRCLIB has nothing, YouTube Music's own (Premium) lyrics stay.
 */
function syncLyricsTab(): void {
  const tab = document.querySelector<HTMLElement>('ytmusic-player-page #tab-renderer[page-type="MUSIC_PAGE_TYPE_TRACK_LYRICS"]');
  const kind = lyrics.state.kind;
  const want = !!tab && settings.enabled && settings.lyrics && (kind === 'synced' || kind === 'plain');
  for (const el of document.querySelectorAll('.verglas-lyrics-host')) if (el !== tab || !want) el.classList.remove('verglas-lyrics-host');
  if (!want) {
    tabView?.el.remove();
    return;
  }
  tabView ??= new LyricsView(lyrics, saveReadings);
  tab.classList.add('verglas-lyrics-host');
  if (tabView.el.parentElement !== tab) tab.prepend(tabView.el);
}
lyrics.subscribe(() => syncLyricsTab());

/* ---- A notification for each new song while you're elsewhere ---- */

let lastNotified = '';
function maybeNotify(t: Track | null): void {
  // Wait for the cover: the bar shows the title a moment before its art.
  if (!settings.enabled || !settings.notify || !t?.title || !t.art || t.ad) return;
  const key = `${t.title}\u0000${t.artist}`;
  if (key === lastNotified) return;
  lastNotified = key;
  // The mini player takes focus from the page while YouTube Music is still in front of you.
  if (mini.isOpen || (!document.hidden && document.hasFocus())) return;
  void tell({ type: MSG.notify, notice: { title: t.title, artist: t.artist, art: artAtSize(t.art, 160) } }, 'send the song notification');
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
    case 'loop':
      return markLoop();
    case 'room':
      // Asked for from another tab, a room that's already open is out of sight: show it, don't close it.
      if (settings.enabled && !(document.hidden && room.isOpen)) room.toggle();
      return;
    case 'seek':
      return seek(c.to);
    case 'speed':
      return setSpeed(c.to);
    case 'sleep':
      return sleep.set(c.choice);
  }
}

function playerState(): PlayerState {
  return {
    title: track?.title ?? '',
    artist: track?.artist ?? '',
    art: track?.art ?? null,
    playing: isPlaying(),
    time: songTime(),
    duration: songLength(),
    liked: track ? likeState() : null,
    speed: practice.speed,
    sleep: sleep.state,
    sleepLeft: sleep.left(),
    line: settings.enabled && settings.lyrics ? lyrics.wordsAt(songTime()) : '',
  };
}

/* ---- Player page open/closed ---- */

function watchPage(): void {
  const sync = () => {
    const layout = document.querySelector('ytmusic-app-layout');
    root.classList.toggle('verglas-page-open', !!layout?.hasAttribute('player-page-open'));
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

/* ---- The song changes, and everything that follows ---- */

let shownKey: string | null | undefined;
function onBar(): void {
  ensureDockButtons();
  syncLyricsTab();
  room.likeState();
  const t = readTrack();
  const key = t?.key ?? null;
  if (key === shownKey) return;
  shownKey = key;
  track = t;
  backdrop.set(t?.art ?? null);
  // An advert's picture isn't the song's, so the look keeps the one it has.
  wallpaper.setArt(t?.ad ? null : (t?.art ?? null));
  practice.setTrack(t ? `${t.title}\u0000${t.artist}` : '');
  room.update(t);
  mini.update(t);
  lyrics.setTrack(t);
  maybeNotify(t);
  recorder.setTrack(t);
  void loadSeeds(t?.art ?? null);
  publishNow();
  sharePlaylists();
  warmNextCover();
}

/** Keep the sidebar's playlists where the home page can offer them. The sidebar fills in a moment after the page. */
let sharedPlaylists = '';
function sharePlaylists(): void {
  const { playlists } = readLibrary();
  const text = JSON.stringify(playlists);
  if (!playlists.length || text === sharedPlaylists || retired()) return;
  sharedPlaylists = text;
  chrome.storage.local.set({ [LIBRARY_KEY]: playlists }).catch((err: unknown) => console.warn('Verglas: could not share your playlists with the home page', err));
}

/** Fetch the next song's cover ahead of time, so its picture and colours are ready when it starts. */
function warmNextCover(): void {
  window.setTimeout(() => {
    const { items, current } = readQueue();
    const art = current >= 0 ? items[current + 1]?.art : null;
    if (!art) return;
    new Image().src = artAtSize(art, 226);
    if (settings.theme === 'cover' && !seedCache.has(artAtSize(art, 120))) void loadSeeds(art);
  }, 4000);
}

/* ---- Keys ---- */

function onKey(e: KeyboardEvent): void {
  lastKey = performance.now();
  if (!settings.enabled) return;
  const take = () => {
    e.preventDefault();
    e.stopPropagation();
  };
  // ⌘K works from anywhere, the search box included, as it does in other apps.
  if ((isMac ? e.metaKey && !e.ctrlKey : e.ctrlKey && !e.metaKey) && !e.altKey && !e.shiftKey && e.code === 'KeyK') {
    take();
    return commands.toggle();
  }
  if (isTypingTarget(e.target) || !e.altKey || !e.shiftKey || e.metaKey || e.ctrlKey) return;
  const keys: Record<string, () => void> = {
    KeyR: markLoop,
    Comma: () => setSpeed(stepSpeed(practice.speed, -1)),
    Period: () => setSpeed(stepSpeed(practice.speed, 1)),
    ...(MiniPlayer.supported ? { KeyM: toggleMini } : {}),
  };
  if (!keys[e.code]) return;
  take();
  keys[e.code]();
}

let lastKey = -Infinity;
/** YouTube Music's - and = keys change the volume without showing it; say what it is now. The Listening Room has its own fader for that. */
function watchVolume(): void {
  document.addEventListener(
    'volumechange',
    () => {
      const level = volume();
      // Only when a key did it: the fade of the sleep timer and a song loading change the volume too.
      if (level === null || !settings.enabled || room.isOpen || performance.now() - lastKey > 300) return;
      hud.show(level ? `Volume ${level}%` : 'Muted', { icon: ICONS.volume, level: level / 100 });
    },
    true,
  );
}

/* ---- Boot ---- */

async function boot(): Promise<void> {
  settings = await loadSettings().catch((err: unknown) => {
    console.warn('Verglas: could not load settings, using defaults', err);
    return { ...DEFAULTS };
  });
  applySettings();

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'sync' || !changes[SETTINGS_KEY]) return;
    const next = sanitize(changes[SETTINGS_KEY].newValue);
    // A change made on this page comes back here too, already applied.
    if (JSON.stringify(next) === JSON.stringify(settings)) return;
    settings = next;
    applySettings();
  });

  chrome.runtime.onMessage.addListener((msg: { type?: string; control?: unknown }, sender, reply) => {
    if (sender.id !== chrome.runtime.id) return;
    if (msg?.type === MSG.commands) {
      if (settings.enabled) commands.open();
      reply({ ok: settings.enabled });
    } else if (msg?.type === MSG.state) {
      reply(playerState());
    } else if (msg?.type === MSG.control) {
      const c = parseControl(msg.control);
      if (c) run(c);
      // The room is Verglas's own, so it's ready now; a hidden tab would run the timer below up to a second late.
      if (c?.do === 'room') return reply({ open: room.isOpen });
      // YouTube Music updates its buttons a beat after the click.
      window.setTimeout(() => reply({ ok: !!c, state: playerState() }), 150);
      return true;
    }
  });

  document.addEventListener('keydown', onKey, true);
  watchVolume();

  const start = () => {
    document.body.prepend(backdrop.el);
    document.body.append(caption.el);
    watchPeek(() => settings.enabled);
    watchPage();
    watchBar(onBar);
    for (const e of ['play', 'pause', 'emptied']) document.addEventListener(e, () => root.classList.toggle('verglas-playing', isPlaying()), true);
    root.classList.toggle('verglas-playing', isPlaying());
    watchLyricsTab();
    window.setTimeout(sharePlaylists, 6000);
  };
  if (document.body) start();
  else document.addEventListener('DOMContentLoaded', start, { once: true });
}

void boot();
