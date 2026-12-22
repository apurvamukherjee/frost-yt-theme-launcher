import { pickSeeds, type Seeds } from '../shared/color.ts';
import { cleanTitle, parseQuery, parseRecords, pickLyrics, primaryArtist, type Lyrics, type LyricsQuery } from '../shared/lyrics.ts';
import { COMMANDS, findPlayerTab, MSG } from '../shared/player.ts';

/**
 * The service worker reads album art pixels for the Cover theme. Content scripts
 * can't: the art is cross-origin and would taint a canvas. The extension's host
 * permissions let this worker fetch it directly. It also looks up lyrics and
 * passes keyboard shortcuts on to the YouTube Music tab.
 */

const ART_HOSTS = /^https:\/\/([a-z0-9-]+\.)*(googleusercontent\.com|ggpht\.com|ytimg\.com)\//i;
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
const lyricsCache = new Map<string, Lyrics>();

class LyricsRequestError extends Error {
  constructor(readonly status: number) {
    super(`LRCLIB answered ${status}`);
  }
}

/** One LRCLIB search; null when it found nothing at all. */
async function search(params: Record<string, string>, duration: number): Promise<Lyrics | null> {
  const res = await fetch(`${LRCLIB}?${new URLSearchParams(params)}`, {
    credentials: 'omit',
    headers: { 'Lrclib-Client': CLIENT },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new LyricsRequestError(res.status);
  const records = parseRecords(await res.json());
  return records.length ? pickLyrics(records, duration) : null;
}

/** Strict search first, then looser ones, stopping at the first synced match. */
async function lyricsFor(q: LyricsQuery): Promise<Lyrics> {
  const title = cleanTitle(q.title, q.artist);
  const key = `${title}\u0000${q.artist}\u0000${Math.round(q.duration)}`.toLowerCase();
  const hit = lyricsCache.get(key);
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
    const got = await search(p, q.duration);
    if (got && rank[got.kind] > rank[best.kind]) best = got;
    if (best.kind === 'synced') break;
  }
  remember(lyricsCache, key, best, 60);
  return best;
}

/* ---- Messages from the content script ---- */

const fromOurPage = (sender: chrome.runtime.MessageSender) => sender.id === chrome.runtime.id && !!sender.tab?.url?.startsWith('https://music.youtube.com/');

chrome.runtime.onMessage.addListener((msg: { type?: string; url?: unknown; query?: unknown }, sender, reply) => {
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
