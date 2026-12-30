/** Your playlists and the song's id, which only the page's own world can see; see content/page.ts. */
export const ASK_LIBRARY = 'verglas:ask-library';
export const TELL_LIBRARY = 'verglas:tell-library';
/** Playlists as last seen in YouTube Music's sidebar, for the home page. */
export const LIBRARY_KEY = 'verglas:library';

export interface Playlist {
  title: string;
  id: string;
}

const isId = (v: unknown): v is string => typeof v === 'string' && /^[\w-]{2,80}$/.test(v);

export function parsePlaylists(v: unknown): Playlist[] {
  if (!Array.isArray(v)) return [];
  const seen = new Set<string>();
  return (v as unknown[]).flatMap((p): Playlist[] => {
    const { title, id } = (p && typeof p === 'object' ? p : {}) as Record<string, unknown>;
    if (typeof title !== 'string' || !title.trim() || !isId(id) || seen.has(id)) return [];
    seen.add(id);
    return [{ title: title.trim().slice(0, 100), id }];
  });
}

export function parseLibrary(v: unknown): { song: string | null; playlists: Playlist[] } {
  const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
  return { song: isId(o.song) ? o.song : null, playlists: parsePlaylists(o.playlists) };
}
