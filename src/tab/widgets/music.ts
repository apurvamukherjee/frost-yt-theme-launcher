import { h, icon, ICONS } from '../../content/dom.ts';
import { ART_HOSTS } from '../../shared/art.ts';
import { LIBRARY_KEY, parsePlaylists } from '../../shared/library.ts';
import { parsePlays, PLAYS_KEY, summarize } from '../../shared/replay.ts';
import { letter, onStored, showCover, warn } from '../kit.ts';
import { openMusic, playlistUrl, searchUrl, songUrl } from '../player.ts';

/** YouTube Music's own list of the songs you've liked, the same for everyone. */
const LIKED = 'LM';
const DAYS = 30;

/** One press to music: your liked songs, your playlists, and what you've played most this month. */
export function music(body: HTMLElement): void {
  const row = h('div', { class: 'shelf' });
  const note = h('p', { class: 'hint' }, 'Open YouTube Music once and your playlists join these.');
  body.append(row, note);
  const tile = (name: string, sub: string, face: Node, url: string) => {
    const b = h('button', { type: 'button', class: 'album', title: sub ? `${name}, ${sub}` : name }, h('span', { class: 'album-face' }, face), h('span', { class: 'album-name' }, name), sub ? h('span', { class: 'album-sub' }, sub) : null);
    b.addEventListener('click', () => void openMusic(url).catch(warn('open YouTube Music')));
    return b;
  };
  async function load(): Promise<void> {
    const got = await chrome.storage.local.get([LIBRARY_KEY, PLAYS_KEY]);
    const lists = parsePlaylists(got[LIBRARY_KEY]).filter((p) => p.id !== LIKED);
    const songs = summarize(parsePlays(got[PLAYS_KEY]), DAYS, Date.now(), 6).topSongs;
    note.hidden = lists.length > 0;
    row.replaceChildren(
      tile('Liked songs', 'Playlist', icon(ICONS.liked), playlistUrl(LIKED)),
      ...songs.map((s) => {
        const art = s.art && ART_HOSTS.test(s.art) ? h('img', { alt: '', loading: 'lazy' }) : null;
        if (art) showCover(art, s.art);
        return tile(s.title, s.artist, art ?? letter(s.title), s.v ? songUrl(s.v) : searchUrl(`${s.title} ${s.artist}`));
      }),
      ...lists.map((p) => tile(p.title, 'Playlist', letter(p.title), playlistUrl(p.id))),
    );
  }
  load().catch(warn('load your music'));
  onStored([LIBRARY_KEY, PLAYS_KEY], () => void load().catch(warn('load your music')));
}
