import { h, ICONS } from '../content/dom.ts';
import { calm } from '../content/sung-line.ts';
import { VisualError } from '../content/visuals/gl.ts';
import { fromHex } from '../shared/color.ts';
import { HOME_KEY, loadHome, moveTo, nudge, PHOTO_KEY, sanitizeHome, saveHome, WIDGETS, type Home, type WidgetId } from '../shared/home.ts';
import { DEFAULTS, loadSettings, NOW_KEY, SETTINGS_KEY, wornPalette, type NowPlaying, type Settings } from '../shared/settings.ts';
import { paletteToCss } from '../shared/themes.ts';
import { Clock } from './clocks.ts';
import { COVER_PX, iconButton, onStored, warn } from './kit.ts';
import { Pane } from './pane.ts';
import { Panel } from './panel.ts';
import { lastCover, loadPicture, sky, wallCovers } from './picture.ts';
import type { Picture } from './pane.ts';
import { focus } from './widgets/focus.ts';
import { links } from './widgets/links.ts';
import { listening } from './widgets/listening.ts';
import { mail } from './widgets/mail.ts';
import { music } from './widgets/music.ts';
import { nowPlaying } from './widgets/now.ts';
import { openTabs } from './widgets/tabs.ts';
import { screenTime } from './widgets/time.ts';
import { today } from './widgets/today.ts';

const FILL: Readonly<Record<WidgetId, (body: HTMLElement) => void>> = { now: nowPlaying, today, focus, music, time: screenTime, mail, tabs: openTabs, listening, links };
/** The browser's own page, under the one address an extension can't replace. */
const PLAIN_TAB = 'chrome://new-tab-page/';
/** The last colours worn, read before the first paint: storage answers only after it. */
const PAINT_KEY = 'verglas:paint';

const root = document.documentElement;
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const systemDark = window.matchMedia('(prefers-color-scheme: dark)');

function wear(css: Record<string, string>, mode: string): void {
  for (const [k, v] of Object.entries(css)) root.style.setProperty(k, v);
  root.style.colorScheme = mode;
  root.classList.toggle('is-light', mode === 'light');
}
const painted = localStorage.getItem(PAINT_KEY);
if (painted) {
  const { css, mode } = JSON.parse(painted) as { css: Record<string, string>; mode: string };
  wear(css, mode);
}

let home: Home = sanitizeHome(null);
let settings: Settings = DEFAULTS;
let pane: Pane | null = null;
let clock: Clock | null = null;
let accent: readonly number[] = [1, 1, 1];

/* ---- Colours and wallpaper ---- */

async function dress(): Promise<void> {
  const [s, got] = await Promise.all([loadSettings(), chrome.storage.local.get(NOW_KEY)]);
  settings = s;
  if (!settings.enabled) return handOver();
  const { palette, mode } = wornPalette(settings, got[NOW_KEY] as NowPlaying | undefined, systemDark.matches);
  const css = paletteToCss(palette);
  wear(css, mode);
  localStorage.setItem(PAINT_KEY, JSON.stringify({ css, mode }));
  root.classList.toggle('verglas-motion', settings.motion);
  accent = fromHex(palette.accent).map((v) => v / 255);
  glaze();
}

function glaze(): void {
  // Motion off holds the wallpaper still too.
  pane?.configure({ scene: settings.motion ? home.scene : 'still', glass: home.glass, ice: home.ice, light: root.classList.contains('is-light'), glow: accent });
}

/** How long the page may stand empty before the sky fills in for a picture that's slow to come. */
const PATIENCE_MS = 250;
let shownPicture = '';
let bare = true;

function put(picture: Picture): void {
  bare = false;
  if (pane) pane.setPicture(picture);
  else $('still').replaceChildren(picture.full);
}

async function hang(): Promise<void> {
  const cover = await lastCover();
  clock?.wear(cover);
  const which = home.source === 'song' ? cover : home.source === 'albums' ? (await wallCovers()).join() : null;
  // The sky has moved on by the next hour.
  const key = `${home.source}\u0000${which || new Date().getHours()}`;
  if (key === shownPicture) return;
  shownPicture = key;
  const coming = loadPicture(home.source);
  // The same small cover the widget shows, a quarter of the size to download. Behind glass it's hard to tell from the real one.
  const small = home.source === 'song' && cover ? loadPicture('song', COVER_PX) : null;
  const soon = await Promise.race([coming, new Promise<null>((r) => window.setTimeout(r, PATIENCE_MS, null))]);
  let landed = !!soon;
  if (!soon && bare && key === shownPicture) put(sky());
  const meanwhile = small?.then((p) => {
    if (p && !landed && key === shownPicture) put(p);
  });
  const picture = await coming;
  landed = !!picture;
  if (!picture) await meanwhile;
  if (key !== shownPicture) return;
  if (picture) put(picture);
  // Asked for again within the minute, or as soon as the connection is back.
  else shownPicture = '';
}

/* ---- Widgets ---- */

const tiles = new Map<WidgetId, HTMLElement>();
let dragged: WidgetId | null = null;

function tileFor(id: WidgetId): HTMLElement {
  const known = tiles.get(id);
  if (known) return known;
  const name = WIDGETS.find((w) => w.id === id)!.name;
  const body = h('div', { class: 'tile-body' });
  const move = (by: 1 | -1) => () => change({ order: nudge(home.order, home.hidden, id, by) });
  const tools = h(
    'div',
    { class: 'tile-tools' },
    iconButton(`Move ${name} back`, 'm12 20 1.41-1.41L7.83 13H20v-2H7.83l5.58-5.59L12 4l-8 8z', move(-1)),
    iconButton(`Move ${name} on`, ICONS.go, move(1)),
    iconButton(`Make ${name} wider or narrower`, 'M3 12l4-4v3h10V8l4 4-4 4v-3H7v3z', () => change({ wide: home.wide.includes(id) ? home.wide.filter((o) => o !== id) : [...home.wide, id] })),
    iconButton(`Hide ${name}`, ICONS.close, () => change({ hidden: [...home.hidden, id] })),
  );
  const tile = h('section', { class: 'tile', 'aria-label': name, 'data-widget': id }, h('header', {}, h('h2', {}, name), tools), body);
  tile.addEventListener('dragstart', (e) => {
    dragged = id;
    tile.classList.add('is-dragged');
    if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move';
  });
  tile.addEventListener('dragend', () => {
    dragged = null;
    tile.classList.remove('is-dragged');
    keep();
  });
  tile.addEventListener('dragover', (e) => {
    if (!dragged) return;
    e.preventDefault();
    if (dragged === id || tile.getAnimations().length) return;
    home = { ...home, order: moveTo(home.order, dragged, id) };
    layout();
  });
  tiles.set(id, tile);
  FILL[id](body);
  return tile;
}

/** Put the widgets where they belong, each gliding there from where it was. */
function layout(): void {
  const grid = $('grid');
  const shown = home.order.filter((id) => !home.hidden.includes(id));
  const was = new Map([...grid.children].map((el) => [el, el.getBoundingClientRect()]));
  const now = shown.map(tileFor);
  now.forEach((tile, i) => tile.classList.toggle('is-wide', home.wide.includes(shown[i])));
  if (now.length !== grid.children.length || now.some((t, i) => grid.children[i] !== t)) {
    const focused = document.activeElement;
    grid.replaceChildren(...now);
    if (focused instanceof HTMLElement && grid.contains(focused)) focused.focus();
  }
  if (calm()) return;
  for (const tile of now) {
    const [a, b] = [was.get(tile), tile.getBoundingClientRect()];
    if (a && (a.left !== b.left || a.top !== b.top)) tile.animate({ translate: [`${a.left - b.left}px ${a.top - b.top}px`, '0 0'] }, { duration: 260, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
  }
}

/* ---- Changes ---- */

let saving = 0;
/** Sync storage takes about two writes a second, and a slider asks for far more. */
function keep(): void {
  window.clearTimeout(saving);
  saving = window.setTimeout(() => {
    saving = 0;
    saveHome(home).catch(warn('save the page'));
  }, 400);
}

function change(patch: Partial<Home>): void {
  home = sanitizeHome({ ...home, ...patch });
  if (patch.on === false) {
    window.clearTimeout(saving);
    void saveHome(home).then(handOver).catch(warn('switch to the browser’s own page'));
    return;
  }
  apply(patch);
  keep();
}

function apply(patch: Partial<Home>): void {
  if ('order' in patch || 'hidden' in patch || 'wide' in patch) layout();
  if ('face' in patch || 'hours' in patch || 'zones' in patch) void lastCover().then((cover) => clock?.set(home, cover)).catch(warn('change the clock'));
  if ('source' in patch) {
    shownPicture = '';
    void hang().catch(warn('change the wallpaper'));
  }
  if ('scene' in patch || 'glass' in patch || 'ice' in patch) glaze();
  if (!$('panel').hidden) panel.show(home);
}

async function handOver(): Promise<void> {
  const tab = await chrome.tabs.getCurrent();
  if (tab?.id !== undefined) await chrome.tabs.update(tab.id, { url: PLAIN_TAB });
}

const panel = new Panel($('panel'), change, () => customise(false));
function customise(open: boolean): void {
  $('panel').hidden = !open;
  document.body.classList.toggle('is-editing', open);
  $('customise').setAttribute('aria-expanded', String(open));
  for (const t of tiles.values()) t.draggable = open;
  if (open) {
    panel.show(home);
    $('panel').querySelector<HTMLElement>('button')?.focus();
  } else $('customise').focus();
}

/* ---- Boot ---- */

async function main(): Promise<void> {
  [home, settings] = await Promise.all([loadHome(), loadSettings()]);
  // Turning Verglas off hands new tabs back as well.
  if (!home.on || !settings.enabled) return handOver();
  // The clock's letters are drawn into the glass, which can't wait for a typeface the way the page can.
  const font = document.fonts.load('800 100px "Verglas Figtree"');
  try {
    pane = new Pane($<HTMLCanvasElement>('pane'));
  } catch (err: unknown) {
    if (!(err instanceof VisualError)) throw err;
    console.warn('Verglas: no glass here, so the wallpaper stands alone', err);
    root.classList.add('no-pane');
  }
  await dress();
  layout();
  $('customise').addEventListener('click', () => customise(!!$('panel').hidden));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !$('panel').hidden) customise(false);
  });
  systemDark.addEventListener('change', () => void dress().catch(warn('change colours')));
  onStored([SETTINGS_KEY, NOW_KEY], () => {
    void dress().catch(warn('change colours'));
    void hang().catch(warn('change the wallpaper'));
  });
  onStored([PHOTO_KEY], () => {
    shownPicture = '';
    void hang().catch(warn('change the wallpaper'));
  });
  onStored([HOME_KEY], () => {
    void loadHome()
      .then((next) => {
        // A change made here comes back too, and may already be behind a newer one that's waiting to be saved.
        if (saving || JSON.stringify(next) === JSON.stringify(home)) return;
        home = next;
        if (!home.on) return handOver();
        apply(home);
      })
      .catch(warn('follow a change from another tab'));
  });
  window.addEventListener('online', () => void hang().catch(warn('change the wallpaper')));
  window.setInterval(() => void (document.hidden || hang().catch(warn('change the wallpaper'))), 60_000);

  // Last, because the cover may be slow to arrive and everything above has to answer meanwhile.
  void hang().catch(warn('hang the wallpaper'));
  await font;
  clock = new Clock($('clock'), pane);
  clock.set(home, await lastCover());
}

void main();
