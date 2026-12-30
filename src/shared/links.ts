export const LINKS_KEY = 'verglas:links';
export const MAX_LINKS = 12;

export interface Link {
  title: string;
  url: string;
}

/** An address the way people type one, or null when it isn't a web page. */
export function toUrl(text: string): string | null {
  const t = text.trim();
  if (!t || /\s/.test(t)) return null;
  let u: URL;
  try {
    u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(t) && !/^[^/]+:\d/.test(t) ? t : `${/^localhost\b/i.test(t) ? 'http' : 'https'}://${t}`);
  } catch {
    // How URL says it can't be read.
    return null;
  }
  const web = u.protocol === 'https:' || u.protocol === 'http:';
  return web && (u.hostname.includes('.') || u.hostname === 'localhost') && u.href.length <= 500 ? u.href : null;
}

export function parseLinks(v: unknown): Link[] {
  if (!Array.isArray(v)) return [];
  return (v as unknown[])
    .flatMap((l): Link[] => {
      const r = (l && typeof l === 'object' ? l : {}) as Record<string, unknown>;
      const url = typeof r.url === 'string' ? toUrl(r.url) : null;
      return url ? [{ url, title: typeof r.title === 'string' && r.title.trim() ? r.title.trim().slice(0, 40) : siteName(url) }] : [];
    })
    .slice(0, MAX_LINKS);
}

/** "https://www.github.com/x" to "github.com". */
export const siteName = (url: string): string => new URL(url).hostname.replace(/^www\./, '');
