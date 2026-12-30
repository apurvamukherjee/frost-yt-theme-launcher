import { h, icon, ICONS } from '../../content/dom.ts';
import { ART_HOSTS, artAtSize, formatTime } from '../../shared/art.ts';
import type { Control, PlayerState } from '../../shared/player.ts';
import { parsePlays, PLAYS_KEY, type Play } from '../../shared/replay.ts';
import { button, iconButton, onStored, poll, warn } from '../kit.ts';
import { askPlayer, control, openMusic, searchUrl, songUrl } from '../player.ts';

/** The song playing in YouTube Music: its cover, the line being sung, and its controls. */
export function nowPlaying(body: HTMLElement): void {
  const cover = h('img', { class: 'np-cover', alt: '' });
  const [title, artist, line] = [h('strong', { class: 'np-title' }), h('span', { class: 'np-artist' }), h('p', { class: 'np-line' })];
  const [at, left] = [h('span'), h('span')];
  const seek = h('input', { type: 'range', min: 0, max: 1, step: 'any', 'aria-label': 'Seek' });
  const tell = (c: Control) => {
    control(c).then(refresh).catch(warn('reach the player'));
  };
  const play = iconButton('Play', ICONS.play, () => tell({ do: 'toggle' }), 'icon-btn is-main');
  const like = iconButton('Like', ICONS.like, () => tell({ do: 'like' }));
  const room = iconButton('Open the Listening Room', ICONS.room, () => {
    control({ do: 'room' })
      .then((open) => (open ? openMusic() : undefined))
      .catch(warn('open the Listening Room'));
  });
  seek.addEventListener('change', () => tell({ do: 'seek', to: Number(seek.value) }));
  const song = h(
    'div',
    { class: 'np' },
    cover,
    h(
      'div',
      { class: 'np-side' },
      title,
      artist,
      line,
      h('div', { class: 'np-seek' }, at, seek, left),
      h('div', { class: 'np-keys' }, iconButton('Previous song', ICONS.prev, () => tell({ do: 'prev' })), play, iconButton('Next song', ICONS.next, () => tell({ do: 'next' })), like, room),
    ),
  );
  const note = h('p', { class: 'hint' });
  const last = h('div', { class: 'np-side' });
  const lastArt = h('img', { class: 'np-cover', alt: '' });
  const none = h('div', { class: 'np' }, lastArt, last);
  body.append(song, none);

  /** Nothing is playing, so the last song heard stands here, ready to play again. */
  const showLast = (p: Play | undefined) => {
    const art = p?.art && ART_HOSTS.test(p.art) ? artAtSize(p.art, 320) : '';
    lastArt.hidden = !art;
    if (art) lastArt.src = art;
    const open = (label: string, url?: string, cls = 'btn') => button(label, () => void openMusic(url).catch(warn('open YouTube Music')), cls);
    last.replaceChildren(
      ...(p ? [h('strong', { class: 'np-title' }, p.title), h('span', { class: 'np-artist' }, p.artist)] : []),
      note,
      h('div', { class: 'foot' }, ...(p ? [open('Play it again', p.v ? songUrl(p.v) : searchUrl(`${p.title} ${p.artist}`), 'btn is-main')] : []), open('Open YouTube Music')),
    );
  };
  const readLast = () => {
    chrome.storage.local
      .get(PLAYS_KEY)
      .then((got) => showLast(parsePlays(got[PLAYS_KEY]).at(-1)))
      .catch(warn('find the last song you heard'));
  };
  readLast();
  onStored([PLAYS_KEY], readLast);

  const show = (s: PlayerState) => {
    const art = s.art ? artAtSize(s.art, 320) : '';
    if (cover.getAttribute('src') !== art) cover.setAttribute('src', art);
    title.textContent = s.title;
    artist.textContent = s.artist;
    line.textContent = s.line;
    if (play.dataset.on !== String(s.playing)) {
      play.dataset.on = String(s.playing);
      play.replaceChildren(icon(s.playing ? ICONS.pause : ICONS.play));
      play.title = s.playing ? 'Pause' : 'Play';
      play.setAttribute('aria-label', play.title);
    }
    like.disabled = s.liked === null;
    like.setAttribute('aria-pressed', String(!!s.liked));
    like.replaceChildren(icon(s.liked ? ICONS.liked : ICONS.like));
    at.textContent = formatTime(s.time);
    left.textContent = formatTime(s.duration);
    // Not from under a finger.
    if (!seek.matches(':active')) {
      seek.max = String(Math.max(1, s.duration));
      seek.value = String(s.time);
    }
    seek.setAttribute('aria-valuetext', `${formatTime(s.time)} of ${formatTime(s.duration)}`);
    seek.style.setProperty('--at', String(s.duration ? s.time / s.duration : 0));
  };
  function refresh(): void {
    askPlayer()
      .then((p) => {
        const playing = p.is === 'on' && !!p.state.title;
        song.hidden = !playing;
        none.hidden = playing;
        if (playing) return show(p.state);
        note.textContent = p.is === 'silent' ? 'Reload the YouTube Music tab once, and its song shows here.' : p.is === 'on' ? 'Nothing is playing. Pick a song and it shows here.' : 'YouTube Music isn’t open.';
      })
      .catch(warn('ask what is playing'));
  }
  poll(body, 500, refresh);
}
