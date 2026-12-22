import { icon, ICONS } from '../content/dom.ts';
import { artAtSize, formatTime } from '../shared/art.ts';
import { COMMANDS, findPlayerTab, MSG, YTM, type Control, type PlayerState } from '../shared/player.ts';
import { DEFAULTS, loadSettings, NOW_KEY, saveSettings, type NowPlaying, type Settings } from '../shared/settings.ts';
import { formatLeft, SLEEP_CHOICES, type SleepChoice, type SleepState } from '../shared/sleep.ts';
import { ACCENTS, isLightPalette, paletteToCss, resolveMode, staticPalette, THEMES, themeById, type AccentId, type Mode, type Palette } from '../shared/themes.ts';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const isMac = /Mac/i.test(navigator.platform);
const keys = (mac: string, other: string) => (isMac ? mac : other);

let settings: Settings = { ...DEFAULTS };
let now: NowPlaying | null = null;

function el<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string> = {}, ...kids: (Node | string)[]) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  e.append(...kids);
  return e;
}

function paint(p: Palette): void {
  for (const [k, v] of Object.entries(paletteToCss(p))) document.documentElement.style.setProperty(k, v);
}

const systemDark = window.matchMedia('(prefers-color-scheme: dark)');
const mode = (): Mode => resolveMode(settings.appearance, systemDark.matches);

function paletteFor(id: Settings['theme'], accent: AccentId): Palette {
  // The tab's last Cover palette was painted in its mode; only reuse it if that still matches.
  if (id === 'cover' && now?.palette && isLightPalette(now.palette) === (mode() === 'light')) return now.palette;
  return staticPalette(themeById(id), accent, mode());
}

/** The popup wears the colours YouTube Music is wearing right now. */
const currentPalette = () => paletteFor(settings.theme, settings.accent);


async function update(patch: Partial<Settings>): Promise<void> {
  settings = { ...settings, ...patch };
  render();
  await saveSettings(settings);
}

const SEGMENTS: Record<'appearance' | 'glass' | 'covers' | 'type', [string, string][]> = {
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
};

function radio(group: HTMLElement, value: string, checked: boolean, label: string, onPick: () => void, ...kids: Node[]) {
  const b = el('button', { type: 'button', role: 'radio', 'aria-checked': String(checked), 'aria-label': label, 'data-value': value }, ...kids);
  b.addEventListener('click', onPick);
  group.append(b);
  return b;
}

/** Arrow keys move between options in a radio group, as on macOS. */
function arrowKeys(group: HTMLElement): void {
  group.addEventListener('keydown', (e) => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
    const items = [...group.querySelectorAll<HTMLButtonElement>('[role="radio"]')];
    const i = items.indexOf(document.activeElement as HTMLButtonElement);
    if (i < 0) return;
    e.preventDefault();
    const step = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1;
    const next = items[(i + step + items.length) % items.length];
    next.focus();
    next.click();
  });
}

function build(): void {
  const themes = $('themes');
  for (const t of THEMES) {
    const preview = el(
      'span',
      { class: 'tile-preview', 'aria-hidden': 'true' },
      el('span', { class: 'tile-side' }),
      el('span', { class: 'tile-card' }),
      el('span', { class: 'tile-dock' }, el('span', { class: 'tile-dot' })),
    );
    preview.dataset.theme = t.id;
    if (t.id === 'cover' && now?.art) preview.style.setProperty('--t-art', `url("${artAtSize(now.art, 120)}")`);
    radio(themes, t.id, false, t.name, () => void update({ theme: t.id }), preview, el('span', { class: 'tile-name' }, t.name));
  }
  arrowKeys(themes);

  const accents = $('accents');
  radio(accents, 'theme', false, 'Theme default', () => void update({ accent: 'theme' }), el('span', { class: 'dot dot-theme' }));
  for (const [id, hex] of Object.entries(ACCENTS)) {
    const dot = el('span', { class: 'dot' });
    dot.style.background = hex;
    radio(accents, id, false, id[0].toUpperCase() + id.slice(1), () => void update({ accent: id as AccentId }), dot);
  }
  arrowKeys(accents);

  for (const seg of document.querySelectorAll<HTMLElement>('.seg[data-key]')) {
    const key = seg.dataset.key as keyof typeof SEGMENTS;
    for (const [value, label] of SEGMENTS[key]) radio(seg, value, false, label, () => void update({ [key]: value } as Partial<Settings>), document.createTextNode(label));
    arrowKeys(seg);
  }

  for (const input of document.querySelectorAll<HTMLInputElement>('input[data-key]')) {
    const key = input.dataset.key as 'backdrop' | 'motion' | 'hideUpsell' | 'lyrics' | 'visualizer' | 'notify' | 'replay';
    input.addEventListener('change', () => void update({ [key]: input.checked }));
  }
  $<HTMLInputElement>('enabled').addEventListener('change', (e) => void update({ enabled: (e.target as HTMLInputElement).checked }));
  const strength = $<HTMLInputElement>('strength');
  strength.addEventListener('input', () => void update({ backdropStrength: Number(strength.value) }));
  $('room').addEventListener('click', () => void openRoom());
  $('room-key').textContent = keys('⌥⇧L', 'Alt+Shift+L');
  $('mini-note').textContent = `Mini player: press ${keys('⌥⇧M', 'Alt+Shift+M')} on YouTube Music, or use its button in the dock.`;
  $('replay').addEventListener('click', () => void chrome.tabs.create({ url: chrome.runtime.getURL('replay.html') }));
  $('keys-edit').addEventListener('click', () => void chrome.tabs.create({ url: 'chrome://extensions/shortcuts' }));
  buildPlayer();
}

/** Theme tiles show each theme in the current mode. */
function paintTiles(): void {
  for (const preview of document.querySelectorAll<HTMLElement>('.tile-preview')) {
    const p = paletteFor(preview.dataset.theme as Settings['theme'], 'theme');
    preview.style.setProperty('--t-bg', p.bg);
    preview.style.setProperty('--t-surface', p.surface);
    preview.style.setProperty('--t-raised', p.raised);
    preview.style.setProperty('--t-accent', p.accent);
  }
}

function render(): void {
  paint(currentPalette());
  paintTiles();
  document.documentElement.style.colorScheme = mode();
  document.body.classList.toggle('is-off', !settings.enabled);
  $<HTMLInputElement>('enabled').checked = settings.enabled;
  const pick = (groupSel: string, value: string) => {
    for (const b of document.querySelectorAll<HTMLElement>(`${groupSel} [role="radio"]`)) {
      const on = b.dataset.value === value;
      b.setAttribute('aria-checked', String(on));
      b.tabIndex = on ? 0 : -1;
    }
  };
  pick('#themes', settings.theme);
  pick('#accents', settings.accent);
  pick('.seg[data-key="appearance"]', settings.appearance);
  pick('.seg[data-key="glass"]', settings.glass);
  pick('.seg[data-key="covers"]', settings.covers);
  pick('.seg[data-key="type"]', settings.type);
  $('theme-blurb').textContent = themeById(settings.theme).blurb;
  for (const input of document.querySelectorAll<HTMLInputElement>('input[data-key]')) {
    input.checked = Boolean(settings[input.dataset.key as keyof Settings]);
  }
  $<HTMLInputElement>('strength').value = String(settings.backdropStrength);
  $('strength-row').hidden = !settings.backdrop;
  $<HTMLInputElement>('strength').disabled = !settings.enabled;
  $('controls').toggleAttribute('inert', !settings.enabled);
  $<HTMLButtonElement>('room').disabled = !settings.enabled;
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
    hero.style.backgroundImage = `url("${artAtSize(now.art, 120)}")`;
    document.body.classList.add('has-art');
  }
}

async function openRoom(): Promise<void> {
  const note = $('room-note');
  const tab = await findPlayerTab();
  if (!tab?.id) {
    note.textContent = 'Opening YouTube Music. Start a song, then open the room again.';
    await chrome.tabs.create({ url: YTM });
    return;
  }
  await chrome.tabs.update(tab.id, { active: true });
  if (tab.windowId !== undefined) await chrome.windows.update(tab.windowId, { focused: true });
  try {
    await chrome.tabs.sendMessage(tab.id, { type: 'frost:room' });
    window.close();
  } catch {
    note.textContent = 'Reload the YouTube Music tab once so Frost can start there.';
  }
}

/* ---- Remote control for the YouTube Music tab ---- */

const SLEEP_LABELS: Record<string, string> = { off: 'Off', 15: '15m', 30: '30m', 45: '45m', 60: '1h', track: 'Song' };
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
}

async function send(control: Control): Promise<void> {
  if (tabId === undefined) return;
  try {
    const res: unknown = await chrome.tabs.sendMessage(tabId, { type: MSG.control, control });
    const state = res && typeof res === 'object' ? (res as { state?: PlayerState }).state : undefined;
    if (state) renderPlayer(state);
  } catch (err: unknown) {
    console.warn('Frost: the YouTube Music tab did not answer', err);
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
    // The tab was opened before Frost was installed or updated, so no content script is listening.
    noPlayer('reload');
  }
}

function noPlayer(why: 'open' | 'reload'): void {
  $('player').hidden = true;
  $('like').hidden = true;
  $('no-player').hidden = false;
  $('no-player-text').textContent = why === 'open' ? 'YouTube Music isn’t open.' : 'Reload YouTube Music once so Frost can control it.';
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
    document.querySelector<HTMLElement>('.hero-bg')!.style.backgroundImage = `url("${artAtSize(p.art, 120)}")`;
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
      el(
        'div',
        { class: 'row' },
        el('span', { class: 'row-label' }, c.description!),
        c.shortcut ? el('kbd', { class: 'key' }, c.shortcut) : el('span', { class: 'unset' }, 'Not set'),
      ),
    );
  list.replaceChildren(
    ...rows,
    el('div', { class: 'row' }, el('span', { class: 'row-label' }, 'Listening Room'), el('kbd', { class: 'key' }, keys('⌥⇧L', 'Alt+Shift+L'))),
    el('div', { class: 'row' }, el('span', { class: 'row-label' }, 'Mini player'), el('kbd', { class: 'key' }, keys('⌥⇧M', 'Alt+Shift+M'))),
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
  void renderShortcuts().catch((err: unknown) => console.warn('Frost: could not list shortcuts', err));
  await poll();
  window.setInterval(() => void poll(), 500);
}

void main();
