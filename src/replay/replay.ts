import { arrowKeys, h } from '../content/dom.ts';
import { ART_HOSTS, artAtSize } from '../shared/art.ts';
import { collectBackup, readBackup, restoreBackup, writeBackup } from '../shared/backup.ts';
import { byHour, change, KEEP_DAYS, overTime, parsePlays, PLAYS_KEY, summarize, type Play, type Summary } from '../shared/replay.ts';
import { loadSettings, NOW_KEY, SETTINGS_KEY, type NowPlaying } from '../shared/settings.ts';
import { chosenTheme, isLightPalette, paletteToCss, resolveMode, staticPalette, type Palette } from '../shared/themes.ts';
import { columns } from './chart.ts';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

let days = 7;
let summary: Summary | null = null;
let palette: Palette;

async function load(): Promise<void> {
  const got = await chrome.storage.local.get(PLAYS_KEY);
  const plays = parsePlays(got[PLAYS_KEY]);
  const now = Date.now();
  summary = summarize(plays, days, now);
  render(summary, change(plays, days, now));
  if (summary.plays) renderCharts(plays, now);
}

const fmt = (n: number) => n.toLocaleString();
const periodName = () => (days === 7 ? 'week' : days === 30 ? 'month' : 'time');
const headline = () => (days >= KEEP_DAYS ? 'All your music' : `Your ${periodName()} in music`);

/** "32 more than the week before", or nothing until there is a week before. */
function versus(diff: number | null): string {
  if (diff === null || days >= KEEP_DAYS) return '';
  const before = `than the ${periodName()} before`;
  if (!diff) return `the same as the ${periodName()} before`;
  return diff > 0 ? `${fmt(diff)} more ${before}` : `${fmt(-diff)} fewer ${before}`;
}

function render(s: Summary, diff: number | null): void {
  $('headline').textContent = headline();
  const empty = s.plays === 0;
  $('empty').hidden = !empty;
  $('lists').hidden = $('charts').hidden = empty;
  $<HTMLButtonElement>('share').disabled = empty;
  const stat = (value: string, label: string, note = '') => h('div', { class: 'stat' }, h('strong', {}, value), h('span', {}, label), note ? h('small', {}, note) : null);
  $('stats').replaceChildren(
    stat(fmt(s.minutes), s.minutes === 1 ? 'minute' : 'minutes', versus(diff)),
    stat(fmt(s.plays), s.plays === 1 ? 'play' : 'plays'),
    stat(fmt(s.streak), s.streak === 1 ? 'day streak' : 'days in a row'),
  );
  $('songs').replaceChildren(
    ...s.topSongs.map((song) => {
      const img = h('img');
      img.alt = '';
      if (song.art) img.src = artAtSize(song.art, 120);
      return h('li', {}, img, h('span', { class: 'what' }, h('strong', {}, song.title), h('span', {}, song.artist)), h('span', { class: 'count' }, `${song.plays}×`));
    }),
  );
  $('artists').replaceChildren(
    ...s.topArtists.map((a) =>
      h('li', {}, h('span', { class: 'what' }, h('strong', {}, a.artist), h('span', {}, `${fmt(a.minutes)} min`)), h('span', { class: 'count' }, `${a.plays}×`)),
    ),
  );
}

const date = (t: number, o: Intl.DateTimeFormatOptions) => new Date(t).toLocaleDateString(undefined, o);
const hour = (n: number) => new Date(2000, 0, 1, n).toLocaleTimeString(undefined, { hour: 'numeric' });

function renderCharts(plays: Play[], now: number): void {
  const buckets = overTime(plays, days, now);
  const weekly = buckets[0].days > 1;
  $('h-time').textContent = weekly ? 'Minutes a week' : 'Minutes a day';
  // A label for every column of a week; otherwise about six, counted back from today.
  const every = buckets.length <= 7 ? 1 : Math.ceil(buckets.length / 6);
  columns(
    $('time'),
    buckets.map((b, i) => ({
      tick: (buckets.length - 1 - i) % every ? '' : buckets.length <= 7 && !weekly ? date(b.from, { weekday: 'short' }) : date(b.from, { day: 'numeric', month: 'short' }),
      name: weekly ? `Week of ${date(b.from, { day: 'numeric', month: 'long' })}` : date(b.from, { weekday: 'long', day: 'numeric', month: 'long' }),
      minutes: b.minutes,
    })),
    weekly ? 'Minutes listened each week' : 'Minutes listened each day',
  );
  columns(
    $('hours'),
    byHour(plays, days, now).map((m, n) => ({ tick: n % 6 ? '' : hour(n), name: `${hour(n)} to ${hour((n + 1) % 24)}`, minutes: m })),
    'Minutes listened by hour of the day',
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
  g.fillText(days >= KEEP_DAYS ? 'My music on YouTube Music' : `My ${periodName()} on YouTube Music`, pad, y);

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
  g.fillStyle = palette.text2;
  g.font = font(600, 26);
  g.fillText('Frost Replay by Apurva', pad, H - 72);

  return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not encode the image'))), 'image/png'));
}

async function download(): Promise<void> {
  if (!summary) return;
  const note = $('note');
  note.textContent = 'Making your image…';
  saveFile(await shareImage(summary), `frost-replay-${days >= KEEP_DAYS ? 'all' : periodName()}.png`);
  note.textContent = 'Saved to your downloads.';
}

function saveFile(blob: Blob, name: string): void {
  const a = h('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}

/* ---- Backup ---- */

async function backUp(): Promise<void> {
  const b = await collectBackup();
  saveFile(new Blob([writeBackup(b)], { type: 'application/json' }), `frost-backup-${new Date().toISOString().slice(0, 10)}.json`);
  $('note').textContent = `Saved ${fmt(b.plays.length)} plays, your settings and lyric timings to your downloads.`;
}

async function restore(file: File): Promise<void> {
  const note = $('note');
  const b = readBackup(await file.text());
  if (!b) {
    note.textContent = 'That file isn’t a Frost backup. Choose the frost-backup file you saved.';
    return;
  }
  const added = await restoreBackup(b, Date.now());
  await dress();
  await load();
  note.textContent = `Restored your settings and ${added === 1 ? '1 play' : `${fmt(added)} plays`} that weren’t here.`;
}

/* ---- Boot ---- */

/** Wear the listener's theme. */
async function dress(): Promise<void> {
  const [settings, got] = await Promise.all([loadSettings(), chrome.storage.local.get(NOW_KEY)]);
  const now = got[NOW_KEY] as NowPlaying | undefined;
  const mode = resolveMode(settings.appearance, window.matchMedia('(prefers-color-scheme: dark)').matches);
  palette =
    settings.theme === 'cover' && now?.palette && isLightPalette(now.palette) === (mode === 'light')
      ? now.palette
      : staticPalette(chosenTheme(settings.theme, settings.custom), settings.accent, mode);
  for (const [k, v] of Object.entries(paletteToCss(palette))) document.documentElement.style.setProperty(k, v);
  document.documentElement.style.colorScheme = mode;
}

async function main(): Promise<void> {
  await dress();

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
  arrowKeys(period);

  $('share').addEventListener('click', () =>
    download().catch((err: unknown) => {
      console.warn('Frost: share image failed', err);
      $('note').textContent = 'Couldn’t make the image. Try again.';
    }),
  );
  const say = (doing: Promise<void>, sorry: string) =>
    void doing.catch((err: unknown) => {
      console.warn(`Frost: ${sorry}`, err);
      $('note').textContent = sorry;
    });
  $('backup').addEventListener('click', () => say(backUp(), 'Couldn’t save the backup. Try again.'));
  const picker = $<HTMLInputElement>('restore-file');
  $('restore').addEventListener('click', () => picker.click());
  picker.addEventListener('change', () => {
    const file = picker.files?.[0];
    if (file) say(restore(file), 'Couldn’t read that backup. Try again.');
    // Cleared, so choosing the same file again still counts as a change.
    picker.value = '';
  });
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
    if (area === 'sync' && changes[SETTINGS_KEY]) void dress();
  });
  await load();
}

void main();
