import { ART_HOSTS, artAtSize } from '../shared/art.ts';
import { pickSeeds, type Seeds } from '../shared/color.ts';
import { findLyrics } from '../shared/lookup.ts';
import { cleanTitle, parseQuery, parseRecords, type LrclibRecord, type Lyrics, type LyricsQuery } from '../shared/lyrics.ts';
import type { GlobalShortcut } from '../shared/shortcuts.ts';
import { fromCache, LYRICS_KEY, OLD_LYRICS_KEYS, parseCache, withLyrics, type LyricsCache } from '../shared/lyrics-cache.ts';
import { MAIL_FEED, parseFeed, type MailAnswer } from '../shared/mail.ts';
import { COMMANDS, findPlayerTab, MSG, parseNotice, type Notice } from '../shared/player.ts';
import { parseUrduWords, URDU_FILE, type UrduWords } from '../shared/urdu.ts';
import { watchFocus } from './focus.ts';
import { watchScreenTime } from './screen-time.ts';

/**
 * The service worker reads album art pixels for the Cover theme. Content scripts
 * can't: the art is cross-origin and would taint a canvas. The extension's host
 * permissions let this worker fetch it directly, for the visualizer too. It also
 * looks up lyrics and passes keyboard shortcuts on to the YouTube Music tab. For the
 * home page it keeps time: on each site, and for the focus timer.
 */
watchScreenTime();
watchFocus();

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
const CLIENT = `Verglas for YouTube Music v${chrome.runtime.getManifest().version}`;

/** Read from disk once per worker, then kept in step with it. */
let onDisk: Promise<LyricsCache> | null = null;
chrome.runtime.onInstalled.addListener(() => void chrome.storage.local.remove(OLD_LYRICS_KEYS));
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

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function search(params: Record<string, string>, patience: number): Promise<LrclibRecord[]> {
  const signal = AbortSignal.timeout(patience);
  for (let tries = 0; ; tries++) {
    const res = await fetch(`${LRCLIB}?${new URLSearchParams(params)}`, {
      credentials: 'omit',
      headers: { 'Lrclib-Client': CLIENT },
      signal,
    });
    if (res.ok) return parseRecords(await res.json());
    // LRCLIB turns away anyone asking too fast, and says how long to wait.
    if (tries > 1 || (res.status !== 429 && res.status !== 503)) throw new Error(`LRCLIB answered ${res.status}`);
    await pause(Math.min(5, Number(res.headers.get('retry-after')) || 1) * 1000);
  }
}

let urdu: Promise<UrduWords> | null = null;
/** The Urdu word list that comes with Verglas, read the first time a song needs it. */
const urduWords = (): Promise<UrduWords> =>
  (urdu ??= fetch(chrome.runtime.getURL(URDU_FILE))
    .then((r) => r.text())
    .then(parseUrduWords));

async function lyricsFor(q: LyricsQuery): Promise<Lyrics> {
  const key = `${cleanTitle(q.title, q.artist)}\u0000${q.artist}\u0000${Math.round(q.duration)}`.toLowerCase();
  const hit = fromCache(await lyricsCache(), key, Date.now());
  if (hit) return hit;
  const { lyrics, keep } = await findLyrics(q, { search, urdu: urduWords });
  if (keep) void keepLyrics(key, lyrics).catch((err: unknown) => console.warn('Verglas: could not keep these lyrics', err));
  return lyrics;
}

/* ---- Song notifications ---- */

const NOTE_ID = 'verglas-now';

/** Artwork as a data: URL, for places that can't load or read it from Google's servers. */
async function inlineArt(url: string): Promise<string> {
  const res = await fetch(url, { credentials: 'omit' });
  if (!res.ok) throw new Error(`Artwork request failed: ${res.status}`);
  const blob = await res.blob();
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return `data:${blob.type || 'image/jpeg'};base64,${btoa(bin)}`;
}

/** Notifications only take extension files or data: URLs. */
async function noteIcon(art: string | null): Promise<string> {
  if (!art || !ART_HOSTS.test(art)) return chrome.runtime.getURL('icons/icon-128.png');
  return inlineArt(artAtSize(art, 160));
}

async function notify(n: Notice): Promise<void> {
  const iconUrl = await noteIcon(n.art).catch((err: unknown) => {
    console.warn('Verglas: notification cover unavailable', err);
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

async function bringForward(tab: chrome.tabs.Tab): Promise<void> {
  if (tab.id !== undefined) await chrome.tabs.update(tab.id, { active: true });
  if (tab.windowId !== undefined) await chrome.windows.update(tab.windowId, { focused: true });
}

chrome.notifications.onClicked.addListener((id) => {
  if (id !== NOTE_ID) return;
  void (async () => {
    await chrome.notifications.clear(NOTE_ID);
    const tab = await findPlayerTab();
    if (tab) await bringForward(tab);
  })().catch((err: unknown) => console.warn('Verglas: could not bring YouTube Music forward', err));
});

chrome.notifications.onButtonClicked.addListener((id) => {
  if (id !== NOTE_ID) return;
  void (async () => {
    const tab = await findPlayerTab();
    if (tab?.id !== undefined) await chrome.tabs.sendMessage(tab.id, { type: MSG.control, control: { do: 'next' } });
  })().catch((err: unknown) => console.warn('Verglas: could not skip from the notification', err));
});

/* ---- Unread mail, for the home page ---- */

/** Asked for from here rather than the page, where a signed-out Gmail would bring up the browser's own password box. */
async function readMail(): Promise<MailAnswer> {
  const res = await fetch(MAIL_FEED, { credentials: 'include', cache: 'no-store' });
  if (res.status === 401 || res.status === 403) return { is: 'signed-out' };
  if (!res.ok) throw new Error(`Gmail answered ${res.status}`);
  const inbox = parseFeed(await res.text());
  // Google sends its sign-in page in place of the feed when a session has run out.
  return inbox ? { is: 'inbox', inbox } : { is: 'signed-out' };
}

/* ---- Messages from the content script and the home page ---- */

const fromHome = (sender: chrome.runtime.MessageSender) => sender.id === chrome.runtime.id && !!sender.url?.startsWith(chrome.runtime.getURL('tab.html'));

const fromOurPage = (sender: chrome.runtime.MessageSender) => sender.id === chrome.runtime.id && !!sender.tab?.url?.startsWith('https://music.youtube.com/');

chrome.runtime.onMessage.addListener((msg: { type?: string; url?: unknown; query?: unknown; notice?: unknown }, sender, reply) => {
  if (msg?.type === MSG.notify) {
    const n = parseNotice(msg.notice);
    if (fromOurPage(sender) && n) notify(n).catch((err: unknown) => console.warn('Verglas: notification failed', err));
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
  if (msg?.type === MSG.mail) {
    // Never to a content script: that one lives inside a web page.
    if (!fromHome(sender)) return;
    readMail()
      .then(reply)
      .catch((err: unknown) => {
        console.warn('Verglas: could not read the mail feed', err);
        reply({ is: 'error' } satisfies MailAnswer);
      });
    return true;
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
        console.warn('Verglas: could not read artwork colours', err);
        reply({ seeds: null });
      });
    return true;
  }
  if (msg?.type === MSG.art) {
    if (!fromOurPage(sender) || typeof msg.url !== 'string' || !ART_HOSTS.test(msg.url)) {
      reply({ art: null });
      return;
    }
    inlineArt(msg.url)
      .then((art) => reply({ art }))
      .catch((err: unknown) => {
        console.warn('Verglas: could not read the artwork', err);
        reply({ art: null });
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
        console.warn('Verglas: lyrics lookup failed', err);
        reply({ lyrics: { kind: 'error' } });
      });
    return true;
  }
});

/** The shortcuts Chrome holds for Verglas, as they're set now. */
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
    const res = (await chrome.tabs.sendMessage(tab.id, { type: MSG.control, control })) as { open?: boolean } | undefined;
    // Only the Listening Room answers with this. Closing it, or asking while Verglas is off, leaves you where you are.
    if (res?.open) await bringForward(tab);
  })().catch((err: unknown) => console.warn(`Verglas: shortcut "${name}" had no player to reach`, err));
});
