import { ART_HOSTS, artAtSize } from '../shared/art.ts';
import { parsePlays, PLAYS_KEY, summarize, type Summary } from '../shared/replay.ts';
import { loadSettings, NOW_KEY, type NowPlaying } from '../shared/settings.ts';
import { isLightPalette, paletteToCss, resolveMode, staticPalette, themeById, type Palette } from '../shared/themes.ts';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...kids: (Node | string)[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  e.append(...kids);
  return e;
}

let days = 7;
let summary: Summary | null = null;
let palette: Palette;

async function load(): Promise<void> {
  const got = await chrome.storage.local.get(PLAYS_KEY);
  summary = summarize(parsePlays(got[PLAYS_KEY]), days, Date.now());
  render(summary);
}

const fmt = (n: number) => n.toLocaleString();
const periodName = () => (days === 7 ? 'week' : 'month');

function render(s: Summary): void {
  $('headline').textContent = `Your ${periodName()} in music`;
  const empty = s.plays === 0;
  $('empty').hidden = !empty;
  $('lists').hidden = empty;
  $<HTMLButtonElement>('share').disabled = empty;
  const stat = (value: string, label: string) => el('div', 'stat', el('strong', '', value), el('span', '', label));
  $('stats').replaceChildren(
    stat(fmt(s.minutes), s.minutes === 1 ? 'minute' : 'minutes'),
    stat(fmt(s.plays), s.plays === 1 ? 'play' : 'plays'),
    stat(fmt(s.streak), s.streak === 1 ? 'day streak' : 'days in a row'),
  );
  $('songs').replaceChildren(
    ...s.topSongs.map((song) => {
      const img = el('img');
      img.alt = '';
      if (song.art) img.src = artAtSize(song.art, 120);
      return el('li', '', img, el('span', 'what', el('strong', '', song.title), el('span', '', song.artist)), el('span', 'count', `${song.plays}×`));
    }),
  );
  $('artists').replaceChildren(
    ...s.topArtists.map((a) =>
      el('li', '', el('span', 'what', el('strong', '', a.artist), el('span', '', `${fmt(a.minutes)} min`)), el('span', 'count', `${a.plays}×`)),
    ),
  );
}

/* ---- Share image ---- */

/** Cross-origin art would taint the canvas; fetched as a blob through the extension's host access, it doesn't. */
async function cover(url: string | null): Promise<ImageBitmap | null> {
  if (!url || !ART_HOSTS.test(url)) return null;
  const res = await fetch(artAtSize(url, 600), { credentials: 'omit' });
  if (!res.ok) throw new Error(`Artwork request failed: ${res.status}`);
  return createImageBitmap(await res.blob());
}

function fit(g: CanvasRenderingContext2D, text: string, max: number): string {
  if (g.measureText(text).width <= max) return text;
  let t = text;
  while (t.length > 1 && g.measureText(`${t}…`).width > max) t = t.slice(0, -1);
  return `${t.trimEnd()}…`;
}

async function shareImage(s: Summary): Promise<Blob> {
  const W = 1080;
  const H = 1350;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  if (!g) throw new Error('No 2D context');
  const font = (weight: number, size: number) => `${weight} ${size}px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`;

  g.fillStyle = palette.bg;
  g.fillRect(0, 0, W, H);
  const art = await cover(s.topSongs[0]?.art ?? null).catch((err: unknown) => {
    console.warn('Frost: share image without a cover', err);
    return null;
  });
  if (art) {
    // The top song's cover, blurred huge, as the card's light.
    g.save();
    g.filter = 'blur(90px) saturate(1.6)';
    g.globalAlpha = 0.7;
    g.drawImage(art, -200, -200, W + 400, W + 400);
    g.restore();
  } else {
    const glow = g.createRadialGradient(W * 0.3, H * 0.15, 0, W * 0.3, H * 0.15, W * 0.9);
    glow.addColorStop(0, palette.glow);
    glow.addColorStop(1, 'transparent');
    g.fillStyle = glow;
    g.fillRect(0, 0, W, H);
  }
  const shade = g.createLinearGradient(0, 0, 0, H);
  shade.addColorStop(0, 'rgba(0,0,0,0)');
  shade.addColorStop(0.55, palette.bg);
  g.fillStyle = shade;
  g.fillRect(0, 0, W, H);

  const pad = 88;
  let y = 120;
  g.fillStyle = palette.text2;
  g.font = font(600, 34);
  g.fillText(`My ${periodName()} on YouTube Music`, pad, y);

  if (art) {
    const size = 420;
    g.save();
    g.shadowColor = 'rgba(0,0,0,0.5)';
    g.shadowBlur = 60;
    g.shadowOffsetY = 30;
    g.beginPath();
    g.roundRect(pad, y + 50, size, size, 28);
    g.clip();
    g.drawImage(art, pad, y + 50, size, size);
    g.restore();
    y += 50 + size;
  }

  y += 100;
  const lead = s.topArtists[0];
  if (lead) {
    g.fillStyle = palette.text2;
    g.font = font(600, 30);
    g.fillText('Top artist', pad, y);
    g.fillStyle = palette.text;
    g.font = font(800, 76);
    g.fillText(fit(g, lead.artist, W - pad * 2), pad, y + 80);
    y += 150;
  }

  g.font = font(600, 30);
  g.fillStyle = palette.text2;
  g.fillText('Top songs', pad, y);
  y += 56;
  s.topSongs.slice(0, 5).forEach((song, i) => {
    g.fillStyle = palette.accent;
    g.font = font(800, 36);
    g.fillText(String(i + 1), pad, y);
    g.fillStyle = palette.text;
    g.font = font(650, 36);
    g.fillText(fit(g, song.title, W - pad * 2 - 70), pad + 60, y);
    g.fillStyle = palette.text2;
    g.font = font(500, 26);
    g.fillText(fit(g, song.artist, W - pad * 2 - 70), pad + 60, y + 36);
    y += 88;
  });

  g.fillStyle = palette.text;
  g.font = font(800, 44);
  g.fillText(`${fmt(s.minutes)} min · ${fmt(s.plays)} plays`, pad, H - 120);
  g.fillStyle = palette.text3;
  g.font = font(600, 26);
  g.fillText('Frost Replay', pad, H - 72);

  return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not encode the image'))), 'image/png'));
}

async function download(): Promise<void> {
  if (!summary) return;
  const note = $('note');
  note.textContent = 'Making your image…';
  const blob = await shareImage(summary);
  const a = el('a');
  a.href = URL.createObjectURL(blob);
  a.download = `frost-replay-${periodName()}.png`;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
  note.textContent = 'Saved to your downloads.';
}

/* ---- Boot ---- */

async function main(): Promise<void> {
  const [settings, got] = await Promise.all([loadSettings(), chrome.storage.local.get(NOW_KEY)]);
  const now = got[NOW_KEY] as NowPlaying | undefined;
  const mode = resolveMode(settings.appearance, window.matchMedia('(prefers-color-scheme: dark)').matches);
  palette =
    settings.theme === 'cover' && now?.palette && isLightPalette(now.palette) === (mode === 'light')
      ? now.palette
      : staticPalette(themeById(settings.theme), settings.accent, mode);
  for (const [k, v] of Object.entries(paletteToCss(palette))) document.documentElement.style.setProperty(k, v);
  document.documentElement.style.colorScheme = mode;

  const period = $('period');
  const buttons = [...period.querySelectorAll<HTMLButtonElement>('[role="radio"]')];
  const pick = (b: HTMLButtonElement) => {
    days = Number(b.dataset.days);
    for (const o of buttons) {
      o.setAttribute('aria-checked', String(o === b));
      o.tabIndex = o === b ? 0 : -1;
    }
    void load();
  };
  for (const b of buttons) b.addEventListener('click', () => pick(b));
  period.addEventListener('keydown', (e) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    const next = buttons[(buttons.indexOf(document.activeElement as HTMLButtonElement) + 1) % buttons.length];
    next.focus();
    pick(next);
  });

  $('share').addEventListener('click', () =>
    download().catch((err: unknown) => {
      console.warn('Frost: share image failed', err);
      $('note').textContent = 'Couldn’t make the image. Try again.';
    }),
  );
  $('clear').addEventListener('click', () => {
    if (!confirm('Clear your whole Replay history? This can’t be undone.')) return;
    chrome.storage.local
      .remove(PLAYS_KEY)
      .then(load)
      .then(() => ($('note').textContent = 'History cleared.'))
      .catch((err: unknown) => console.warn('Frost: could not clear history', err));
  });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes[PLAYS_KEY]) void load();
  });
  await load();
}

void main();
