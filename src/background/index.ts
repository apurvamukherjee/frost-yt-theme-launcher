import { ART_HOSTS, artAtSize } from '../shared/art.ts';
import { pickSeeds, type Seeds } from '../shared/color.ts';
import { cleanTitle, parseQuery, parseRecords, pickLyrics, primaryArtist, type Lyrics, type LyricsQuery } from '../shared/lyrics.ts';
import type { GlobalShortcut } from '../shared/shortcuts.ts';
import { fromCache, LYRICS_KEY, OLD_LYRICS_KEY, parseCache, withLyrics, type LyricsCache } from '../shared/lyrics-cache.ts';
import { COMMANDS, findPlayerTab, MSG, parseNotice, type Notice } from '../shared/player.ts';

/**
 * The service worker reads album art pixels for the Cover theme. Content scripts
 * can't: the art is cross-origin and would taint a canvas. The extension's host
 * permissions let this worker fetch it directly. It also looks up lyrics and
 * passes keyboard shortcuts on to the YouTube Music tab.
 */

const cache = new Map<string, Seeds>();

function remember<V>(map: Map<string, V>, key: string, value: V, max: number): void {
  map.set(key, value);
  if (map.size > max) map.delete(map.keys().next().value!);
}

async function seedsFor(url: string): Promise<Seeds> {
  const hit = cache.get(url);
  if (hit) return hit;
  const res = await fetch(url, { credentials: 'omit' });
  if (!res.ok) throw new Error(`Artwork request failed: ${res.status}`);
  const bitmap = await createImageBitmap(await res.blob(), { resizeWidth: 48, resizeHeight: 48, resizeQuality: 'medium' });
  const canvas = new OffscreenCanvas(48, 48);
  const g = canvas.getContext('2d');
  if (!g) throw new Error('No 2D context');
  g.drawImage(bitmap, 0, 0);
  bitmap.close();
  const seeds = pickSeeds(g.getImageData(0, 0, 48, 48).data);
  remember(cache, url, seeds, 100);
  return seeds;
}

/* ---- Lyrics from LRCLIB ---- */

const LRCLIB = 'https://lrclib.net/api/search';
// LRCLIB asks apps to name themselves; browsers won't let an extension set User-Agent.
const CLIENT = `Frost for YouTube Music v${chrome.runtime.getManifest().version}`;

/** Read from disk once per worker, then kept in step with it. */
let onDisk: Promise<LyricsCache> | null = null;
chrome.runtime.onInstalled.addListener(() => void chrome.storage.local.remove(OLD_LYRICS_KEY));
const lyricsCache = (): Promise<LyricsCache> =>
  (onDisk ??= chrome.storage.local
    .get(LYRICS_KEY)
    .then((got) => parseCache(got[LYRICS_KEY]))
    .catch(() => ({})));

/** Chained onto the last read or write, so two songs kept at once can't lose one another. */
async function keepLyrics(key: string, lyrics: Lyrics): Promise<void> {
  onDisk = lyricsCache().then((c) => withLyrics(c, key, lyrics, Date.now()));
  await chrome.storage.local.set({ [LYRICS_KEY]: await onDisk });
}

/** One LRCLIB search; null when it found nothing at all. */
async function search(params: Record<string, string>, q: LyricsQuery): Promise<Lyrics | null> {
  const res = await fetch(`${LRCLIB}?${new URLSearchParams(params)}`, {
    credentials: 'omit',
    headers: { 'Lrclib-Client': CLIENT },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`LRCLIB answered ${res.status}`);
  const records = parseRecords(await res.json());
  return records.length ? pickLyrics(records, q.duration, q.artist) : null;
}

/** Strict search first, then looser ones, stopping at the first synced match. */
async function lyricsFor(q: LyricsQuery): Promise<Lyrics> {
  const title = cleanTitle(q.title, q.artist);
  const key = `${title}\u0000${q.artist}\u0000${Math.round(q.duration)}`.toLowerCase();
  const hit = fromCache(await lyricsCache(), key, Date.now());
  if (hit) return hit;
  const lead = primaryArtist(q.artist);
  const tries: Record<string, string>[] = [
    { track_name: title, artist_name: q.artist },
    { track_name: title, artist_name: lead },
    { q: `${lead} ${title}`.trim() },
  ];
  const seen = new Set<string>();
  const attempts = tries
    .map((p) => Object.fromEntries(Object.entries(p).filter(([, v]) => v)))
    .filter((p) => {
      const k = JSON.stringify(p);
      return !seen.has(k) && seen.add(k);
    });
  const rank: Record<Lyrics['kind'], number> = { synced: 3, plain: 2, instrumental: 1, none: 0, error: 0 };
  let best: Lyrics = { kind: 'none' };
  for (const p of attempts) {
    const got = await search(p, q);
    if (got && rank[got.kind] > rank[best.kind]) best = got;
    if (best.kind === 'synced') break;
  }
  void keepLyrics(key, best).catch((err: unknown) => console.warn('Frost: could not keep these lyrics', err));
  return best;
}

/* ---- Song notifications ---- */

const NOTE_ID = 'frost-now';

/** Notifications only take extension files or data: URLs, so the cover is fetched and inlined. */
async function noteIcon(art: string | null): Promise<string> {
  const fallback = chrome.runtime.getURL('icons/icon-128.png');
  if (!art || !ART_HOSTS.test(art)) return fallback;
  const res = await fetch(artAtSize(art, 160), { credentials: 'omit' });
  if (!res.ok) throw new Error(`Artwork request failed: ${res.status}`);
  const blob = await res.blob();
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return `data:${blob.type || 'image/jpeg'};base64,${btoa(bin)}`;
}

async function notify(n: Notice): Promise<void> {
  const iconUrl = await noteIcon(n.art).catch((err: unknown) => {
    console.warn('Frost: notification cover unavailable', err);
    return chrome.runtime.getURL('icons/icon-128.png');
  });
  // Reusing one id replaces the last song's card instead of stacking them.
  await chrome.notifications.clear(NOTE_ID);
  await chrome.notifications.create(NOTE_ID, {
    type: 'basic',
    iconUrl,
    title: n.title,
    message: n.artist,
    contextMessage: 'YouTube Music',
    silent: true,
    buttons: [{ title: 'Next' }],
  });
}

chrome.notifications.onClicked.addListener((id) => {
  if (id !== NOTE_ID) return;
  void (async () => {
    await chrome.notifications.clear(NOTE_ID);
    const tab = await findPlayerTab();
    if (tab?.id === undefined) return;
    await chrome.tabs.update(tab.id, { active: true });
    if (tab.windowId !== undefined) await chrome.windows.update(tab.windowId, { focused: true });
  })().catch((err: unknown) => console.warn('Frost: could not bring YouTube Music forward', err));
});

chrome.notifications.onButtonClicked.addListener((id) => {
  if (id !== NOTE_ID) return;
  void (async () => {
    const tab = await findPlayerTab();
    if (tab?.id !== undefined) await chrome.tabs.sendMessage(tab.id, { type: MSG.control, control: { do: 'next' } });
  })().catch((err: unknown) => console.warn('Frost: could not skip from the notification', err));
});

/* ---- Messages from the content script ---- */

const fromOurPage = (sender: chrome.runtime.MessageSender) => sender.id === chrome.runtime.id && !!sender.tab?.url?.startsWith('https://music.youtube.com/');

chrome.runtime.onMessage.addListener((msg: { type?: string; url?: unknown; query?: unknown; notice?: unknown }, sender, reply) => {
  if (msg?.type === MSG.notify) {
    const n = parseNotice(msg.notice);
    if (fromOurPage(sender) && n) notify(n).catch((err: unknown) => console.warn('Frost: notification failed', err));
    return;
  }
  if (msg?.type === MSG.replay) {
    if (fromOurPage(sender)) void chrome.tabs.create({ url: chrome.runtime.getURL('replay.html') });
    return;
  }
  if (msg?.type === MSG.editKeys) {
    if (fromOurPage(sender)) void chrome.tabs.create({ url: 'chrome://extensions/shortcuts' });
    return;
  }
  if (msg?.type === MSG.keys) {
    globalShortcuts()
      .then((keys) => reply({ keys }))
      .catch(() => reply({ keys: [] }));
    return true;
  }
  if (msg?.type === MSG.seeds) {
    // Only our own content script on YouTube Music, and only for artwork hosts.
    if (!fromOurPage(sender) || typeof msg.url !== 'string' || !ART_HOSTS.test(msg.url)) {
      reply({ seeds: null });
      return;
    }
    seedsFor(msg.url)
      .then((seeds) => reply({ seeds }))
      .catch((err: unknown) => {
        console.warn('Frost: could not read artwork colours', err);
        reply({ seeds: null });
      });
    return true;
  }
  if (msg?.type === MSG.lyrics) {
    const q = parseQuery(msg.query);
    if (!fromOurPage(sender) || !q) {
      reply({ lyrics: { kind: 'error' } });
      return;
    }
    lyricsFor(q)
      .then((lyrics) => reply({ lyrics }))
      .catch((err: unknown) => {
        console.warn('Frost: lyrics lookup failed', err);
        reply({ lyrics: { kind: 'error' } });
      });
    return true;
  }
});

/** The shortcuts Chrome holds for Frost, as they're set now. */
async function globalShortcuts(): Promise<GlobalShortcut[]> {
  const order = Object.keys(COMMANDS);
  const all = await chrome.commands.getAll();
  return all
    .filter((c) => c.name && c.description)
    .sort((a, b) => order.indexOf(a.name!) - order.indexOf(b.name!))
    .map((c) => ({ does: c.description!, keys: c.shortcut ?? '' }));
}

/* ---- Keyboard shortcuts, including global ones that work while Chrome is in the background ---- */

chrome.commands.onCommand.addListener((name) => {
  const control = COMMANDS[name];
  if (!control) return;
  void (async () => {
    const tab = await findPlayerTab();
    if (tab?.id === undefined) return;
    await chrome.tabs.sendMessage(tab.id, { type: MSG.control, control });
  })().catch((err: unknown) => console.warn(`Frost: shortcut "${name}" had no player to reach`, err));
});
