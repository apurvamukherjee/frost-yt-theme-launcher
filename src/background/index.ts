import { pickSeeds, type Seeds } from '../shared/color.ts';

/**
 * The service worker reads album art pixels for the Cover theme. Content scripts
 * can't: the art is cross-origin and would taint a canvas. The extension's host
 * permissions let this worker fetch it directly.
 */

const ART_HOSTS = /^https:\/\/([a-z0-9-]+\.)*(googleusercontent\.com|ggpht\.com|ytimg\.com)\//i;
const cache = new Map<string, Seeds>();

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
  cache.set(url, seeds);
  if (cache.size > 100) cache.delete(cache.keys().next().value!);
  return seeds;
}

chrome.runtime.onMessage.addListener((msg: { type?: string; url?: unknown }, sender, reply) => {
  if (msg?.type !== 'frost:seeds') return;
  // Only our own content script on YouTube Music, and only for artwork hosts.
  if (sender.id !== chrome.runtime.id || typeof msg.url !== 'string' || !ART_HOSTS.test(msg.url)) {
    reply({ seeds: null });
    return;
  }
  seedsFor(msg.url)
    .then((seeds) => reply({ seeds }))
    .catch(() => reply({ seeds: null }));
  return true;
});
