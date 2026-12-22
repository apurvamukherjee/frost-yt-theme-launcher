/** Google's image servers, which the extension may read artwork from. */
export const ART_HOSTS = /^https:\/\/([a-z0-9-]+\.)*(googleusercontent\.com|ggpht\.com|ytimg\.com)\//i;

/**
 * YouTube Music serves Google-hosted artwork with a size suffix such as
 * `=w60-h60-l90-rj`. Ask for a bigger square; leave other URLs alone.
 */
export function artAtSize(url: string, size: number): string {
  if (!/googleusercontent\.com|ggpht\.com/.test(url)) return url;
  if (/=w\d+-h\d+/.test(url)) return url.replace(/=w\d+-h\d+/, `=w${size}-h${size}`);
  if (/=s\d+/.test(url)) return url.replace(/=s\d+/, `=s${size}`);
  return url;
}

/** Seconds to m:ss or h:mm:ss. */
export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const s = Math.floor(seconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}

/** YouTube Music bylines read "Artist • Album • 2016"; split them. */
export function splitByline(byline: string): { artist: string; album: string } {
  const parts = byline
    .split('•')
    .map((p) => p.trim())
    .filter(Boolean);
  return { artist: parts[0] ?? '', album: parts.length > 2 ? parts[1] : '' };
}
