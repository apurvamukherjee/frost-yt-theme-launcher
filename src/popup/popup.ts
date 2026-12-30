import { arrowKeys, cssUrl, h, icon, ICONS } from '../content/dom.ts';
import { canTranslate } from '../content/translate.ts';
import { artAtSize, formatTime } from '../shared/art.ts';
import { COMMANDS, findPlayerTab, MSG, YTM, type Control, type PlayerState } from '../shared/player.ts';
import { formatSpeed, parseSpeed } from '../shared/practice.ts';
import { loadHome, saveHome } from '../shared/home.ts';
import { DEFAULTS, loadSettings, NOW_KEY, saveSettings, type NowPlaying, type Settings } from '../shared/settings.ts';
import { pageShortcuts } from '../shared/shortcuts.ts';
import { formatLeft, SLEEP_CHOICES, type SleepChoice, type SleepState } from '../shared/sleep.ts';
import { ACCENTS, chosenTheme, isLightPalette, paletteToCss, resolveMode, staticPalette, THEMES, themeById, type AccentId, type Mode, type Palette } from '../shared/themes.ts';
import { LOOKS } from '../shared/visuals.ts';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const isMac = /Mac/i.test(navigator.platform);

let settings: Settings = { ...DEFAULTS };
let now: NowPlaying | null = null;

function paint(p: Palette): void {
  for (const [k, v] of Object.entries(paletteToCss(p))) document.documentElement.style.setProperty(k, v);
}

const systemDark = window.matchMedia('(prefers-color-scheme: dark)');
const mode = (): Mode => resolveMode(settings.appearance, systemDark.matches);

function paletteFor(id: Settings['theme'], accent: AccentId): Palette {
  // The tab's last Cover palette was painted in its mode; only reuse it if that still matches.
  if (id === 'cover' && now?.palette && isLightPalette(now.palette) === (mode() === 'light')) return now.palette;
  return staticPalette(chosenTheme(id, settings.custom), accent, mode());
}

/** The popup wears the colours YouTube Music is wearing right now. */
const currentPalette = () => paletteFor(settings.theme, settings.accent);

/** Chrome sync takes about two writes a second at most, and a slider asks for far more. */
const SAVE_EVERY_MS = 500;
let saving = 0;
let savedAt = 0;

function save(): void {
  window.clearTimeout(saving);
  saving = 0;
  savedAt = performance.now();
  saveSettings(settings).catch((err: unknown) => console.warn('Verglas: could not save the settings', err));
}

function update(patch: Partial<Settings>): void {
  settings = { ...settings, ...patch };
  render();
  const wait = SAVE_EVERY_MS - (performance.now() - savedAt);
  if (wait <= 0) save();
  else saving ||= window.setTimeout(save, wait);
}
// Closing the popup mid-wait mustn't lose the last change.
window.addEventListener('pagehide', () => saving && save());

const SEGMENTS: Record<'appearance' | 'glass' | 'covers' | 'type' | 'lyricsSize', [string, string][]> = {
  appearance: [
    ['dark', 'Dark'],
    ['light', 'Light'],
    ['auto', 'Auto'],
  ],
  glass: [
    ['off', 'Off'],
    ['regular', 'Regular'],
    ['clear', 'Clear'],
  ],
  covers: [
    ['flat', 'Flat'],
    ['tilt', '3D'],
    ['vinyl', 'Vinyl'],
  ],
  type: [
    ['system', 'System'],
    ['editorial', 'Editorial'],
    ['youtube', 'YouTube'],
  ],
  lyricsSize: [
    ['small', 'Small'],
    ['medium', 'Medium'],
    ['large', 'Large'],
  ],
};

/** Settings that are on or off. */
type Switch = { [K in keyof Settings]: Settings[K] extends boolean ? K : never }[keyof Settings];

/** The two places the visualizer can fill, and which setting holds each one's look. */
const PLACES = [
  { key: 'visualRoom', label: 'Listening Room' },
  { key: 'visualApp', label: 'Behind the app' },
] as const;
let place: (typeof PLACES)[number] = PLACES[0];

function radio(group: HTMLElement, value: string, checked: boolean, label: string, onPick: () => void, ...kids: Node[]) {
  const b = h('button', { type: 'button', role: 'radio', 'aria-checked': String(checked), 'aria-label': label, 'data-value': value }, ...kids);
  b.addEventListener('click', onPick);
  group.append(b);
  return b;
}

function build(): void {
  const themes = $('themes');
  for (const t of THEMES) {
    const preview = h(
      'span',
      { class: 'tile-preview', 'aria-hidden': 'true' },
      h('span', { class: 'tile-side' }),
      h('span', { class: 'tile-card' }),
      h('span', { class: 'tile-dock' }, h('span', { class: 'tile-dot' })),
    );
    preview.dataset.theme = t.id;
    if (t.id === 'cover' && now?.art) preview.style.setProperty('--t-art', cssUrl(artAtSize(now.art, 120)));
    radio(themes, t.id, false, t.name, () => update({ theme: t.id }), preview, h('span', { class: 'tile-name' }, t.name));
  }
  arrowKeys(themes);

  const accents = $('accents');
  radio(accents, 'theme', false, 'Theme default', () => update({ accent: 'theme' }), h('span', { class: 'dot dot-theme' }));
  for (const [id, hex] of Object.entries(ACCENTS)) {
    const dot = h('span', { class: 'dot' });
    dot.style.background = hex;
    radio(accents, id, false, id[0].toUpperCase() + id.slice(1), () => update({ accent: id as AccentId }), dot);
  }
  arrowKeys(accents);

  for (const seg of document.querySelectorAll<HTMLElement>('.seg[data-key]')) {
    const key = seg.dataset.key as keyof typeof SEGMENTS;
    for (const [value, label] of SEGMENTS[key]) radio(seg, value, false, label, () => update({ [key]: value } as Partial<Settings>), document.createTextNode(label));
    arrowKeys(seg);
  }

  for (const input of document.querySelectorAll<HTMLInputElement>('input[data-key]')) {
    const key = input.dataset.key as Switch;
    input.addEventListener('change', () => update({ [key]: input.checked }));
  }
  $<HTMLInputElement>('enabled').addEventListener('change', (e) => update({ enabled: (e.target as HTMLInputElement).checked }));
  const strength = $<HTMLInputElement>('strength');
  strength.addEventListener('input', () => update({ backdropStrength: Number(strength.value) }));
  for (const input of document.querySelectorAll<HTMLInputElement>('input[data-custom]')) {
    input.addEventListener('input', () => update({ custom: { ...settings.custom, [input.dataset.custom!]: Number(input.value) } }));
  }
  const homeOn = $<HTMLInputElement>('home-on');
  const warnHome = (err: unknown) => console.warn('Verglas: could not read or save the new tab switch', err);
  loadHome().then((home) => (homeOn.checked = home.on), warnHome);
  homeOn.addEventListener('change', () => void loadHome().then((home) => saveHome({ ...home, on: homeOn.checked })).catch(warnHome));
  // Brave and older Chromes have no translator, so the switch would do nothing there.
  $('translate-row').hidden = !canTranslate();
  buildVisualizer();
  buildTabs();
  for (const [id, face] of [
    ['room', ICONS.room],
    ['replay', ICONS.replay],
    ['commands', ICONS.search],
  ] as const)
    document.querySelector(`#${id} .tile-icon`)!.append(icon(face));
  $('room').addEventListener('click', () => void openInTab({ type: MSG.control, control: { do: 'room' } }));
  $('commands').addEventListener('click', () => void openInTab({ type: MSG.commands }));
  $('replay').addEventListener('click', () => void chrome.tabs.create({ url: chrome.runtime.getURL('replay.html') }));
  $('keys-edit').addEventListener('click', () => void chrome.tabs.create({ url: 'chrome://extensions/shortcuts' }));
  buildPlayer();
}

function buildVisualizer(): void {
  const places = $('visual-place');
  for (const p of PLACES) {
    radio(places, p.key, false, p.label, () => {
      place = p;
      renderVisualizer();
    }, document.createTextNode(p.label));
  }
  arrowKeys(places);
  const looks = $('visual-looks');
  for (const l of LOOKS) {
    const preview = h('span', { class: 'tile-preview', 'aria-hidden': 'true' });
    preview.style.setProperty('--t-art', cssUrl(`looks/${l.id}.jpg`));
    radio(looks, l.id, false, l.name, () => update({ [place.key]: l.id }), preview, h('span', { class: 'tile-name' }, l.name));
  }
  arrowKeys(looks);
  const on = $<HTMLInputElement>('visual-on');
  on.addEventListener('change', () => update({ [place.key]: on.checked ? DEFAULTS[place.key] : 'off' }));
  const reaction = $<HTMLInputElement>('reaction');
  reaction.addEventListener('input', () => update({ visualReaction: Number(reaction.value) }));
}

function renderVisualizer(): void {
  const look = settings[place.key];
  pick('#visual-place', place.key);
  pick('#visual-looks', look);
  // With nothing chosen no tile is checked, but Tab must still reach the group.
  if (look === 'off') $('visual-looks').querySelector<HTMLElement>('[role="radio"]')!.tabIndex = 0;
  $('visual-options').hidden = !settings.visualizer;
  $('visual-looks').classList.toggle('is-none', look === 'off');
  $<HTMLInputElement>('visual-on').checked = look !== 'off';
  $('visual-on-label').textContent = `Show it ${place.key === 'visualRoom' ? 'in the Listening Room' : 'behind the app'}`;
  $('visual-blurb').textContent = LOOKS.find((l) => l.id === look)?.blurb ?? 'Off here. Pick a look to turn it on.';
  $<HTMLInputElement>('reaction').value = String(settings.visualReaction);
  $('visual-still').hidden = !settings.visualizer || !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

const TABS = ['look', 'listen', 'keys'] as const;
const TAB_KEY = 'frost:popup-tab';

/** The settings in three short lists instead of one long one. The popup opens where you left it. */
function buildTabs(): void {
  const show = (id: (typeof TABS)[number], focus = false) => {
    for (const t of TABS) {
      const tab = $(`tab-${t}`);
      tab.setAttribute('aria-selected', String(t === id));
      tab.tabIndex = t === id ? 0 : -1;
      $(`panel-${t}`).hidden = t !== id;
    }
    if (focus) $(`tab-${id}`).focus();
    localStorage.setItem(TAB_KEY, id);
  };
  for (const t of TABS) $(`tab-${t}`).addEventListener('click', () => show(t));
  $('tabs').addEventListener('keydown', (e) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    const i = TABS.findIndex((t) => $(`tab-${t}`) === document.activeElement);
    if (!step || i < 0) return;
    e.preventDefault();
    show(TABS[(i + step + TABS.length) % TABS.length], true);
  });
  show(TABS.find((t) => t === localStorage.getItem(TAB_KEY)) ?? 'look');
}

/** Theme tiles show each theme in the current mode. */
function paintTiles(): void {
  for (const preview of document.querySelectorAll<HTMLElement>('#themes .tile-preview')) {
    const p = paletteFor(preview.dataset.theme as Settings['theme'], 'theme');
    preview.style.setProperty('--t-bg', p.bg);
    preview.style.setProperty('--t-surface', p.surface);
    preview.style.setProperty('--t-raised', p.raised);
    preview.style.setProperty('--t-accent', p.accent);
  }
}

/** Mark one option of a radio group as chosen. */
function pick(groupSel: string, value: string): void {
  for (const b of document.querySelectorAll<HTMLElement>(`${groupSel} [role="radio"]`)) {
    const on = b.dataset.value === value;
    b.setAttribute('aria-checked', String(on));
    b.tabIndex = on ? 0 : -1;
  }
}

function render(): void {
  paint(currentPalette());
  paintTiles();
  document.documentElement.style.colorScheme = mode();
  document.body.classList.toggle('is-off', !settings.enabled);
  $<HTMLInputElement>('enabled').checked = settings.enabled;
  pick('#themes', settings.theme);
  pick('#accents', settings.accent);
  for (const key of Object.keys(SEGMENTS) as (keyof typeof SEGMENTS)[]) pick(`.seg[data-key="${key}"]`, settings[key]);
  $('theme-blurb').textContent = themeById(settings.theme).blurb;
  for (const input of document.querySelectorAll<HTMLInputElement>('input[data-key]')) {
    input.checked = settings[input.dataset.key as Switch];
  }
  $('custom').hidden = settings.theme !== 'custom';
  for (const input of document.querySelectorAll<HTMLInputElement>('input[data-custom]')) {
    input.value = String(settings.custom[input.dataset.custom as keyof Settings['custom']]);
  }
  $('c-depth').style.setProperty('--hue', String(settings.custom.hue));
  $<HTMLInputElement>('strength').value = String(settings.backdropStrength);
  // The slider also sets how bright the visualizer is behind the app.
  $('strength-row').hidden = !settings.backdrop && !(settings.visualizer && settings.visualApp !== 'off');
  renderVisualizer();
  $<HTMLInputElement>('strength').disabled = !settings.enabled;
  $('controls').toggleAttribute('inert', !settings.enabled);
}

function renderNow(): void {
  const img = $<HTMLImageElement>('np-img');
  const hero = document.querySelector<HTMLElement>('.hero-bg')!;
  if (now?.title) {
    $('np-title').textContent = now.title;
    $('np-artist').textContent = now.artist;
  }
  if (now?.art) {
    img.src = artAtSize(now.art, 240);
    hero.style.backgroundImage = cssUrl(artAtSize(now.art, 120));
    document.body.classList.add('has-art');
  }
}

/** Bring YouTube Music forward with something of Verglas's open in it. */
async function openInTab(message: Record<string, unknown>): Promise<void> {
  const note = $('room-note');
  const tab = await findPlayerTab();
  if (!tab?.id) {
    note.textContent = 'Opening YouTube Music. Start a song, then try again.';
    await chrome.tabs.create({ url: YTM });
    return;
  }
  await chrome.tabs.update(tab.id, { active: true });
  if (tab.windowId !== undefined) await chrome.windows.update(tab.windowId, { focused: true });
  try {
    await chrome.tabs.sendMessage(tab.id, message);
    window.close();
  } catch (err: unknown) {
    console.warn('Verglas: the YouTube Music tab did not answer', err);
    note.textContent = 'Reload the YouTube Music tab once so Verglas can start there.';
  }
}

/* ---- Remote control for the YouTube Music tab ---- */

const SLEEP_LABELS: Record<string, string> = { off: 'Off', 15: '15m', 30: '30m', 45: '45m', 60: '1h', track: 'Song' };
const QUICK_SPEEDS = [0.75, 1, 1.25, 1.5, 2];
let tabId: number | undefined;
let scrubbing = false;
let lastArt: string | null = null;

function buildPlayer(): void {
  $('prev').append(icon(ICONS.prev));
  $('next').append(icon(ICONS.next));
  $('play').append(icon(ICONS.play));
  $('like').append(icon(ICONS.like));
  $('sleep-icon').append(icon(ICONS.moon));
  $('prev').addEventListener('click', () => void send({ do: 'prev' }));
  $('next').addEventListener('click', () => void send({ do: 'next' }));
  $('play').addEventListener('click', () => void send({ do: 'toggle' }));
  $('like').addEventListener('click', () => void send({ do: 'like' }));

  const bar = $<HTMLInputElement>('seek');
  bar.addEventListener('input', () => {
    scrubbing = true;
    $('t-now').textContent = formatTime((Number(bar.value) / 1000) * Number(bar.dataset.duration ?? 0));
  });
  bar.addEventListener('change', () => {
    scrubbing = false;
    void send({ do: 'seek', to: (Number(bar.value) / 1000) * Number(bar.dataset.duration ?? 0) });
  });

  const group = $('sleep');
  for (const choice of SLEEP_CHOICES) {
    const label = choice === 'track' ? 'Pause when this song ends' : choice === 'off' ? 'No sleep timer' : `Pause in ${choice} minutes`;
    const b = radio(group, String(choice), choice === 'off', label, () => void send({ do: 'sleep', choice }), document.createTextNode(SLEEP_LABELS[String(choice)]));
    b.title = label;
  }
  arrowKeys(group);

  $('speed-icon').append(icon(ICONS.speed));
  const speeds = $('speed');
  for (const rate of QUICK_SPEEDS) {
    radio(speeds, String(rate), rate === 1, rate === 1 ? 'Normal speed' : `${formatSpeed(rate)} speed`, () => void send({ do: 'speed', to: rate }), document.createTextNode(formatSpeed(rate)));
  }
  arrowKeys(speeds);
}

async function send(control: Control): Promise<void> {
  if (tabId === undefined) return;
  try {
    const res: unknown = await chrome.tabs.sendMessage(tabId, { type: MSG.control, control });
    const state = res && typeof res === 'object' ? (res as { state?: PlayerState }).state : undefined;
    if (state) renderPlayer(state);
  } catch (err: unknown) {
    console.warn('Verglas: the YouTube Music tab did not answer', err);
    noPlayer('reload');
  }
}

/** Ask the tab what's playing, now and twice a second while the popup is open. */
async function poll(): Promise<void> {
  const tab = await findPlayerTab();
  tabId = tab?.id;
  if (tabId === undefined) return noPlayer('open');
  try {
    const state = (await chrome.tabs.sendMessage(tabId, { type: MSG.state })) as PlayerState | undefined;
    if (state && typeof state === 'object' && typeof state.title === 'string') renderPlayer(state);
    else noPlayer('reload');
  } catch {
    // The tab was opened before Verglas was installed or updated, so no content script is listening.
    noPlayer('reload');
  }
}

function noPlayer(why: 'open' | 'reload'): void {
  $('player').hidden = true;
  $('like').hidden = true;
  $('no-player').hidden = false;
  $('no-player-text').textContent = why === 'open' ? 'YouTube Music isn’t open.' : 'Reload YouTube Music once so Verglas can control it.';
  const btn = $<HTMLButtonElement>('no-player-btn');
  btn.textContent = why === 'open' ? 'Open YouTube Music' : 'Reload tab';
  btn.onclick = () => {
    if (why === 'open') void chrome.tabs.create({ url: YTM });
    else if (tabId !== undefined) void chrome.tabs.reload(tabId);
    window.close();
  };
}

function renderPlayer(p: PlayerState): void {
  $('no-player').hidden = true;
  $('player').hidden = !p.title;
  if (p.title) {
    $('np-title').textContent = p.title;
    $('np-artist').textContent = p.artist;
  }
  if (p.art && p.art !== lastArt) {
    lastArt = p.art;
    $<HTMLImageElement>('np-img').src = artAtSize(p.art, 240);
    document.querySelector<HTMLElement>('.hero-bg')!.style.backgroundImage = cssUrl(artAtSize(p.art, 120));
    document.body.classList.add('has-art');
  }

  const play = $('play');
  play.replaceChildren(icon(p.playing ? ICONS.pause : ICONS.play));
  play.setAttribute('aria-label', p.playing ? 'Pause' : 'Play');
  play.title = p.playing ? 'Pause' : 'Play';

  const likeBtn = $('like');
  likeBtn.hidden = p.liked === null;
  likeBtn.setAttribute('aria-pressed', String(!!p.liked));
  likeBtn.replaceChildren(icon(p.liked ? ICONS.liked : ICONS.like));
  likeBtn.title = p.liked ? 'Remove like' : 'Like';
  likeBtn.setAttribute('aria-label', likeBtn.title);

  const bar = $<HTMLInputElement>('seek');
  bar.dataset.duration = String(p.duration);
  bar.disabled = !p.duration;
  if (!scrubbing) {
    bar.value = String(p.duration ? Math.round((p.time / p.duration) * 1000) : 0);
    $('t-now').textContent = formatTime(p.time);
  }
  bar.style.setProperty('--fill', `${p.duration ? (p.time / p.duration) * 100 : 0}%`);
  $('t-total').textContent = formatTime(p.duration);

  renderSleep(p.sleep, p.sleepLeft);
  renderSpeed(parseSpeed(p.speed) ?? 1);
}

function renderSpeed(rate: number): void {
  for (const b of $('speed').querySelectorAll<HTMLElement>('[role="radio"]')) {
    const on = b.dataset.value === String(rate);
    b.setAttribute('aria-checked', String(on));
    // The page can be at a speed this row doesn't offer; keep one button reachable by Tab even then.
    b.tabIndex = on || (!QUICK_SPEEDS.includes(rate) && b.dataset.value === '1') ? 0 : -1;
  }
}

function renderSleep(s: SleepState, left: number | null): void {
  const active: SleepChoice | null = s.mode === 'off' ? 'off' : s.mode === 'track' ? 'track' : null;
  for (const b of $('sleep').querySelectorAll<HTMLElement>('[role="radio"]')) {
    // A running clock timer lights no preset: 30m chosen ten minutes ago isn't "30m" any more.
    const on = b.dataset.value === String(active);
    b.setAttribute('aria-checked', String(on));
    b.tabIndex = on || (active === null && b.dataset.value === 'off') ? 0 : -1;
  }
  const note = $('sleep-note');
  if (s.mode === 'timer' && left !== null) note.textContent = `Pausing in ${formatLeft(left)}, with a gentle fade.`;
  else if (s.mode === 'track') note.textContent = 'Pausing when this song ends.';
  else note.textContent = '';
}

async function renderShortcuts(): Promise<void> {
  const list = $('shortcuts');
  const commands = await chrome.commands.getAll();
  const order = Object.keys(COMMANDS);
  const rows = commands
    .filter((c) => c.name && c.description)
    .sort((a, b) => order.indexOf(a.name!) - order.indexOf(b.name!))
    .map((c) =>
      h(
        'div',
        { class: 'row' },
        h('span', { class: 'row-label' }, c.description!),
        c.shortcut ? h('kbd', { class: 'key' }, c.shortcut) : h('span', { class: 'unset' }, 'Not set'),
      ),
    );
  list.replaceChildren(...rows);
  $('page-keys').replaceChildren(
    ...pageShortcuts(isMac).map(({ does, keys }) =>
      h('div', { class: 'row' }, h('span', { class: 'row-label' }, does), h('kbd', { class: 'key' }, keys.map((k) => k.join(isMac ? '' : '+')).join(' and '))),
    ),
  );
}

systemDark.addEventListener('change', () => render());

async function main(): Promise<void> {
  const [s, got] = await Promise.all([loadSettings(), chrome.storage.local.get(NOW_KEY)]);
  settings = s;
  now = (got[NOW_KEY] as NowPlaying | undefined) ?? null;
  build();
  renderNow();
  render();
  requestAnimationFrame(() => document.body.classList.add('ready'));
  void renderShortcuts().catch((err: unknown) => console.warn('Verglas: could not list shortcuts', err));
  await poll();
  window.setInterval(() => void poll(), 500);
}

void main();
