import { artAtSize } from '../shared/art.ts';
import { DEFAULTS, loadSettings, NOW_KEY, saveSettings, type NowPlaying, type Settings } from '../shared/settings.ts';
import { ACCENTS, paletteToCss, staticPalette, THEMES, themeById, type AccentId, type Palette } from '../shared/themes.ts';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const YTM = 'https://music.youtube.com/';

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

/** The popup wears the colours YouTube Music is wearing right now. */
function currentPalette(): Palette {
  if (settings.theme === 'cover' && now?.palette) return now.palette;
  return staticPalette(themeById(settings.theme), settings.accent);
}

async function update(patch: Partial<Settings>): Promise<void> {
  settings = { ...settings, ...patch };
  render();
  await saveSettings(settings);
}

const SEGMENTS: Record<'glass' | 'covers' | 'type', [string, string][]> = {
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
    const p = t.id === 'cover' && now?.palette ? now.palette : staticPalette(t, 'theme');
    const preview = el(
      'span',
      { class: 'tile-preview', 'aria-hidden': 'true' },
      el('span', { class: 'tile-side' }),
      el('span', { class: 'tile-card' }),
      el('span', { class: 'tile-dock' }, el('span', { class: 'tile-dot' })),
    );
    preview.style.setProperty('--t-bg', p.bg);
    preview.style.setProperty('--t-surface', p.surface);
    preview.style.setProperty('--t-raised', p.raised);
    preview.style.setProperty('--t-accent', p.accent);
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

  for (const seg of document.querySelectorAll<HTMLElement>('.seg')) {
    const key = seg.dataset.key as keyof typeof SEGMENTS;
    for (const [value, label] of SEGMENTS[key]) radio(seg, value, false, label, () => void update({ [key]: value } as Partial<Settings>), document.createTextNode(label));
    arrowKeys(seg);
  }

  for (const input of document.querySelectorAll<HTMLInputElement>('input[data-key]')) {
    const key = input.dataset.key as 'backdrop' | 'visualizer' | 'motion' | 'hideUpsell';
    input.addEventListener('change', () => void update({ [key]: input.checked }));
  }
  $<HTMLInputElement>('enabled').addEventListener('change', (e) => void update({ enabled: (e.target as HTMLInputElement).checked }));
  const strength = $<HTMLInputElement>('strength');
  strength.addEventListener('input', () => void update({ backdropStrength: Number(strength.value) }));
  $('room').addEventListener('click', () => void openRoom());
}

function render(): void {
  paint(currentPalette());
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

async function ytmTab(): Promise<chrome.tabs.Tab | undefined> {
  const [active] = await chrome.tabs.query({ active: true, currentWindow: true, url: `${YTM}*` });
  if (active) return active;
  const [any] = await chrome.tabs.query({ url: `${YTM}*` });
  return any;
}

async function openRoom(): Promise<void> {
  const note = $('room-note');
  const tab = await ytmTab();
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

async function main(): Promise<void> {
  const [s, got] = await Promise.all([loadSettings(), chrome.storage.local.get(NOW_KEY)]);
  settings = s;
  now = (got[NOW_KEY] as NowPlaying | undefined) ?? null;
  build();
  renderNow();
  render();
  requestAnimationFrame(() => document.body.classList.add('ready'));
}

void main();
