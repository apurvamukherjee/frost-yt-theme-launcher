import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import type { Covers } from '../src/shared/settings.ts';

/*
 * A stand-in for the page: enough of it to build the real Listening Room and mini player, and to carry a key press past
 * every listener in the order Chrome does. YouTube Music's side of it does what the real one was seen to do: it plays
 * and pauses on Space from a capturing listener on the document, whatever has the focus.
 */
interface Press {
  type: string;
  code: string;
  repeat: boolean;
  target: Spot;
  defaultPrevented: boolean;
  preventDefault(): void;
  stopPropagation(): void;
  stopImmediatePropagation(): void;
}

class Spot {
  up: Spot | null = null;
  private heard: { type: string; fn: (e: Press) => void; capture: boolean }[] = [];
  addEventListener(type: string, fn: (e: Press) => void, how?: boolean | { capture?: boolean }): void {
    this.heard.push({ type, fn, capture: typeof how === 'object' ? !!how.capture : !!how });
  }
  removeEventListener(type: string, fn: (e: Press) => void): void {
    this.heard = this.heard.filter((l) => l.type !== type || l.fn !== fn);
  }
  send(type: string, init: { code?: string; repeat?: boolean; altKey?: boolean; shiftKey?: boolean } = {}): Press {
    let stopped = false;
    let cut = false;
    const e: Press = {
      type,
      code: '',
      repeat: false,
      ...init,
      target: this,
      defaultPrevented: false,
      preventDefault: () => void (e.defaultPrevented = true),
      stopPropagation: () => void (stopped = true),
      stopImmediatePropagation: () => void (stopped = cut = true),
    };
    const path: Spot[] = [];
    for (let at: Spot | null = this; at; at = at.up) path.push(at);
    const visit = (at: Spot, capture: boolean) => {
      if (stopped) return;
      for (const l of [...at.heard]) if (l.type === type && l.capture === capture && !cut) l.fn(e);
    };
    for (const at of [...path].reverse()) visit(at, true);
    for (const at of path) visit(at, false);
    return e;
  }
}

class Tag extends Spot {
  readonly tagName: string;
  children: Tag[] = [];
  hidden = false;
  inert = false;
  isContentEditable = false;
  readonly dataset: Record<string, string> = {};
  readonly style = { setProperty() {} };
  private readonly attrs = new Map<string, string>();
  readonly classList = {
    contains: (c: string) => this.classes().includes(c),
    add: (...c: string[]) => this.setAttribute('class', [...new Set([...this.classes(), ...c])].join(' ')),
    remove: (...c: string[]) => this.setAttribute('class', this.classes().filter((x) => !c.includes(x)).join(' ')),
    toggle: (c: string, on = !this.classes().includes(c)) => (on ? this.classList.add(c) : this.classList.remove(c)),
  };
  constructor(tag: string) {
    super();
    this.tagName = tag.toUpperCase();
  }
  get src(): string {
    return this.getAttribute('src') ?? '';
  }
  set src(v: string) {
    this.setAttribute('src', v);
  }
  private classes(): string[] {
    return (this.getAttribute('class') ?? '').split(' ').filter(Boolean);
  }
  setAttribute(k: string, v: string): void {
    this.attrs.set(k, v);
    if (k === 'hidden') this.hidden = true;
  }
  getAttribute(k: string): string | null {
    return this.attrs.get(k) ?? null;
  }
  hasAttribute(k: string): boolean {
    return this.attrs.has(k);
  }
  removeAttribute(k: string): void {
    this.attrs.delete(k);
  }
  append(...kids: (Tag | string)[]): void {
    for (const k of kids) {
      if (typeof k === 'string') continue;
      k.remove();
      k.up = this;
      this.children.push(k);
    }
  }
  replaceChildren(...kids: Tag[]): void {
    for (const k of [...this.children]) k.remove();
    this.append(...kids);
  }
  remove(): void {
    if (this.up instanceof Tag) this.up.children = this.up.children.filter((k) => k !== this);
    this.up = null;
  }
  contains(t: Spot | null): boolean {
    return !!t && (t === this || this.contains(t.up));
  }
  /** One simple selector or several: `button`, `.class`, `#id`, `:focus-visible`, `bar #id`. */
  matches(sel: string): boolean {
    return sel.split(',').some((one) => {
      const last = one.trim().split(' ').at(-1)!;
      return last.split(/(?=[.#:])/).every((p) => {
        if (p === ':focus-visible') return doc.activeElement === this;
        if (p.startsWith('.')) return this.classList.contains(p.slice(1));
        if (p.startsWith('#')) return this.getAttribute('id') === p.slice(1);
        return p.toUpperCase() === this.tagName;
      });
    });
  }
  closest(sel: string): Tag | null {
    return this.matches(sel) ? this : this.up instanceof Tag ? this.up.closest(sel) : null;
  }
  querySelectorAll(sel: string): Tag[] {
    return this.children.flatMap((k) => [...(k.matches(sel) ? [k] : []), ...k.querySelectorAll(sel)]);
  }
  querySelector(sel: string): Tag | null {
    return this.querySelectorAll(sel)[0] ?? null;
  }
  get lastElementChild(): Tag | null {
    return this.children.at(-1) ?? null;
  }
  focus(): void {
    doc.activeElement = this;
  }
  click(): void {
    this.send('click');
  }
  dispatchEvent(e: Event): boolean {
    return !this.send(e.type).defaultPrevented;
  }
  getBoundingClientRect() {
    return { left: 0, top: 0, width: 0, height: 0 };
  }
}

class Doc extends Spot {
  readonly documentElement = new Tag('html');
  readonly head = new Tag('head');
  readonly body = new Tag('body');
  activeElement: Tag = this.body;
  fullscreenElement = null;
  hidden = false;
  createElement = (tag: string) => new Tag(tag);
  createElementNS = (_: string, tag: string) => new Tag(tag);
  readonly view: Spot;
  constructor(view: Spot) {
    super();
    this.view = this.up = view;
    this.documentElement.up = this;
    this.documentElement.append(this.head, this.body);
  }
  querySelector = (sel: string) => this.documentElement.querySelector(sel);
  querySelectorAll = (sel: string) => this.documentElement.querySelectorAll(sel);
  dispatchEvent = () => true;
}

let win: Spot;
let doc: Doc;
let player: { paused: boolean; pressed: number };

const put = (name: string, value: unknown) => Object.defineProperty(globalThis, name, { configurable: true, writable: true, value });

/** A page with a song playing, and YouTube Music listening on it. */
beforeEach(() => {
  win = new Spot();
  doc = new Doc(win);
  player = { paused: false, pressed: 0 };
  const toggle = () => {
    player.paused = !player.paused;
    player.pressed++;
  };
  const bar = new Tag('ytmusic-player-bar');
  const play = new Tag('yt-icon-button');
  play.setAttribute('id', 'play-pause-button');
  play.addEventListener('click', toggle);
  bar.append(play);
  doc.body.append(bar);
  doc.addEventListener(
    'keydown',
    (e) => {
      if (e.code !== 'Space') return;
      e.preventDefault();
      toggle();
    },
    true,
  );
  put('window', Object.assign(win, { setTimeout: () => 0, clearTimeout() {}, matchMedia: () => ({ matches: true }) }));
  put('document', doc);
  put('Element', Tag);
  put('HTMLElement', Tag);
  put('requestAnimationFrame', () => 0);
  put('ResizeObserver', class { observe() {} });
  put('navigator', {});
  put('chrome', { runtime: { getURL: (p: string) => p } });
});

/** Press a key on whatever has the focus. A focused button is clicked by Space unless something called it off, as in Chrome. */
function press(code: string, on: Doc = doc, repeat = false): void {
  const at = on.activeElement;
  if (!at.send('keydown', { code, repeat }).defaultPrevented && code === 'Space' && at.tagName === 'BUTTON') at.click();
}

const src = (file: string) => fileURLToPath(new URL(`../src/content/${file}`, import.meta.url));
const { outputFiles } = await build({
  stdin: { contents: `export { Room } from ${JSON.stringify(src('room.ts'))}; export { MiniPlayer } from ${JSON.stringify(src('mini.ts'))}; export { readTrack } from ${JSON.stringify(src('track.ts'))};`, resolveDir: src('.') },
  bundle: true,
  format: 'esm',
  write: false,
  loader: { '.css': 'text' },
});
type Real = Pick<typeof import('../src/content/room.ts') & typeof import('../src/content/mini.ts') & typeof import('../src/content/track.ts'), 'Room' | 'MiniPlayer' | 'readTrack'>;
const { Room, MiniPlayer, readTrack } = (await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`)) as Real;

const noLyrics = { subscribe() {}, state: { kind: 'none' }, song: () => ({ t: 0, at: 0, rate: 1, running: false }), wordsAt: () => '' } as never;

/** The visualizer, which draws nothing here: only what the Room tells it is kept. */
const wallpaper = (told: boolean[] = []) => ({ roomHost: new Tag('div'), setRoomOpen: (open: boolean) => void told.push(open) }) as never;

let room: InstanceType<typeof Room>;

function openRoom(covers: Covers = 'tilt'): Tag {
  room = new Room(noLyrics, () => {}, { loop: { a: null, b: null }, speed: 1 } as never, wallpaper(), () => {});
  room.setCovers(covers);
  room.open();
  return doc.querySelector('#verglas-room')!;
}

test('in the Listening Room, one press of Space plays or pauses once', () => {
  const room = openRoom();
  assert.equal(doc.activeElement, room);
  press('Space');
  assert.deepEqual(player, { paused: true, pressed: 1 });
  press('Space');
  assert.deepEqual(player, { paused: false, pressed: 2 });
});

test('Space plays and pauses from anywhere in the Room, a focused button included', () => {
  const room = openRoom();
  for (const at of [doc.body, ...room.querySelectorAll('.is-tool'), room.querySelector('.is-play')!, room.querySelector('.verglas-seek-input')!]) {
    player.pressed = 0;
    at.focus();
    press('Space');
    assert.equal(player.pressed, 1, `on ${at.tagName} ${at.getAttribute('class') ?? ''}`);
  }
  assert.equal(room.classList.contains('is-queue'), false);
});

test('holding Space down counts as one press', () => {
  openRoom();
  press('Space');
  for (let i = 0; i < 5; i++) press('Space', doc, true);
  assert.deepEqual(player, { paused: true, pressed: 1 });
});

test('with the Room closed, Space is left to YouTube Music', () => {
  const room = new Room(noLyrics, () => {}, { loop: { a: null, b: null }, speed: 1 } as never, wallpaper(), () => {});
  room.open();
  room.close();
  press('Space');
  assert.deepEqual(player, { paused: true, pressed: 1 });
});

test('the Room’s key opens and closes it while Verglas is on, and does nothing while it’s off', () => {
  const room = new Room(noLyrics, () => {}, { loop: { a: null, b: null }, speed: 1 } as never, wallpaper(), () => {});
  const key = () => doc.activeElement.send('keydown', { code: 'KeyL', altKey: true, shiftKey: true }).defaultPrevented;
  assert.deepEqual([key(), room.isOpen], [false, false]);
  doc.documentElement.classList.add('verglas-on');
  assert.deepEqual([key(), room.isOpen], [true, true]);
  assert.deepEqual([key(), room.isOpen], [true, false]);
});

test('the visualizer stays in the Room until it has faded out, and while it’s open again', () => {
  const later: (() => void)[] = [];
  Object.assign(win, { setTimeout: (fn: () => void) => later.push(fn) });
  const told: boolean[] = [];
  const room = new Room(noLyrics, () => {}, { loop: { a: null, b: null }, speed: 1 } as never, wallpaper(told), () => {});
  room.open();
  room.close();
  assert.deepEqual(told, [true]);
  room.open();
  for (const fn of later.splice(0)) fn();
  assert.deepEqual(told, [true, true]);
  room.close();
  for (const fn of later.splice(0)) fn();
  assert.deepEqual(told, [true, true, false]);
});

test('in the mini player, Space plays or pauses even after a click on another button', async () => {
  const own = new Doc(new Spot());
  put('window', Object.assign(win, { documentPictureInPicture: { requestWindow: async () => Object.assign(own.view, { document: own }) } }));
  const mini = new MiniPlayer(noLyrics);
  await mini.toggle();
  const skips: string[] = [];
  const next = new Tag('button');
  next.setAttribute('class', 'next-button');
  next.addEventListener('click', () => skips.push('next'));
  doc.querySelector('ytmusic-player-bar')!.append(next);

  press('Space', own);
  assert.equal(player.pressed, 1);
  const skip = own.body.querySelectorAll('button.is-skip')[1];
  assert.equal(skip.getAttribute('aria-label'), 'Next');
  own.activeElement = skip;
  skip.click();
  press('Space', own);
  assert.equal(player.pressed, 2);
  press('Space', own, true);
  assert.equal(player.pressed, 2);
  assert.deepEqual(skips, ['next']);
});

/* ---- The volume ---- */

/**
 * YouTube Music's volume as it was seen to work: its slider says 0 while muted, its mute button brings the level back, or 20
 * when there's none to bring back, and anything above 0 unmutes.
 */
function slider(start: number) {
  let kept = start;
  const el = new Tag('tp-yt-paper-slider');
  el.setAttribute('id', 'volume-slider');
  const level = () => Number(el.getAttribute('aria-valuenow'));
  const show = (v: number) => {
    el.setAttribute('aria-valuenow', String(v));
    doc.send('volumechange');
  };
  el.addEventListener('change', () => show((kept = Number(el.getAttribute('value')))));
  const mute = new Tag('yt-icon-button');
  mute.setAttribute('class', 'volume');
  mute.addEventListener('click', () => show(level() ? 0 : (kept ||= 20)));
  doc.querySelector('ytmusic-player-bar')!.append(el, mute);
  show(start);
  return { level, show };
}

const fader = () => doc.querySelector('.verglas-volume')!;
const key = (code: string, shiftKey = false) => void doc.activeElement.send('keydown', { code, shiftKey });

test('up and down move YouTube Music’s own slider, a little at a time with Shift, and stop at its ends', () => {
  const yt = slider(90);
  openRoom();
  key('ArrowUp', true);
  assert.equal(yt.level(), 91);
  for (let i = 0; i < 3; i++) key('ArrowUp');
  assert.equal(yt.level(), 100);
  key('ArrowDown');
  assert.equal(yt.level(), 95);
  key('ArrowDown', true);
  assert.equal(yt.level(), 94);
});

test('muting keeps the level, and unmuting or turning it up goes back to it', () => {
  const yt = slider(64);
  openRoom();
  const on = () => [yt.level(), fader().classList.contains('is-muted'), fader().classList.contains('has-mark')];
  key('KeyM');
  assert.deepEqual(on(), [0, true, true]);
  key('KeyM');
  assert.deepEqual(on(), [64, false, false]);
  key('KeyM');
  key('ArrowDown');
  assert.deepEqual(on(), [0, true, true]);
  key('ArrowUp');
  assert.deepEqual(on(), [69, false, false]);
});

test('turned down to nothing, there’s no level to go back to, and unmuting is left to YouTube Music', () => {
  const yt = slider(5);
  openRoom();
  key('ArrowDown');
  assert.deepEqual([yt.level(), fader().classList.contains('has-mark')], [0, false]);
  key('KeyM');
  assert.equal(yt.level(), 20);
});

test('the fader follows YouTube Music’s own keys, and shows itself when they move it', () => {
  const yt = slider(40);
  openRoom();
  assert.equal(fader().classList.contains('is-shown'), false);
  yt.show(50);
  assert.equal(fader().classList.contains('is-shown'), true);
  key('ArrowUp');
  assert.equal(yt.level(), 55);
});

test('before YouTube Music has a slider, the volume keys do nothing', () => {
  openRoom();
  key('ArrowUp');
  const yt = slider(70);
  assert.equal(yt.level(), 70);
});

test('with the fader focused, left and right are volume and don’t skip the song', () => {
  const yt = slider(40);
  let skips = 0;
  const next = new Tag('button');
  next.setAttribute('class', 'next-button');
  next.addEventListener('click', () => skips++);
  doc.querySelector('ytmusic-player-bar')!.append(next);
  openRoom();
  fader().querySelector('input')!.focus();
  key('ArrowRight');
  key('ArrowLeft', true);
  assert.deepEqual([yt.level(), skips], [44, 0]);
  room.close();
  room.open();
  doc.querySelector('#verglas-room')!.focus();
  key('ArrowRight');
  assert.deepEqual([yt.level(), skips], [44, 1]);
});

test('a list with the focus keeps up and down for scrolling', () => {
  const yt = slider(40);
  const rows = new Tag('div');
  rows.setAttribute('class', 'verglas-room-rows');
  openRoom().append(rows);
  rows.focus();
  key('ArrowUp');
  assert.equal(yt.level(), 40);
});

/* ---- The Listening Room's covers ---- */

const SONGS = ['Amber Road', 'Blue Harbour', 'Copper Sky', 'Dune Line'];
const art = (song: string, size: number) => `https://lh3.googleusercontent.com/${song[0]}=w${size}-h${size}-l90-rj`;

/** YouTube Music's bar and queue with those songs, and pictures that only load when they're told to. */
function songs() {
  const el = (tag: string, cls: string, props: object = {}, ...kids: Tag[]) => {
    const made = Object.assign(new Tag(tag), props);
    made.setAttribute('class', cls);
    made.append(...kids);
    return made;
  };
  const rows = SONGS.map((s) => el('ytmusic-player-queue-item', '', {}, el('span', 'song-title', { textContent: s }), el('img', '', { src: art(s, 60) })));
  doc.body.append(el('ytmusic-player-queue', '', {}, ...rows));
  const title = el('span', 'title');
  const thumb = el('img', 'image');
  doc.querySelector('ytmusic-player-bar')!.append(title, thumb);
  const asked: { src: string; onload?: () => void }[] = [];
  put('Image', function (this: { src: string }) {
    asked.push(this);
  });
  return {
    /** What the bar shows. */
    play(song: string) {
      Object.assign(title, { textContent: song });
      Object.assign(thumb, { src: art(song, 60) });
    },
    /** The row the queue has marked. */
    mark: (song: string) => rows.forEach((r, i) => (SONGS[i] === song ? r.setAttribute('selected', '') : r.removeAttribute('selected'))),
    load: (src: string) => asked.filter((i) => i.src === src).forEach((i) => i.onload?.()),
  };
}

/** The songs on the covers by their first letters, from left to right, with the current one in brackets. */
function row(): string {
  const covers = doc.querySelectorAll('.verglas-cover').filter((c) => !c.classList.contains('is-away'));
  const x = (c: Tag) => Number(/translateX\((-?[\d.]+)%/.exec((c.style as unknown as { transform: string }).transform)?.[1] ?? 0);
  return covers
    .sort((a, b) => x(a) - x(b))
    .map((c) => (c.classList.contains('is-current') ? `[${picture(c)[0]}]` : picture(c)[0]))
    .join('');
}
/** Which song's picture a cover shows, and how large: `A 400`. */
const picture = (c: Tag) => c.querySelector('img')!.src.replace(/.*\/(\w)=w(\d+)-.*/, '$1 $2') || 'blank';
const current = () => picture(doc.querySelectorAll('.is-current').find((c) => !c.classList.contains('is-away'))!);

test('the covers follow the song in the bar, even before the queue marks its row', () => {
  const yt = songs();
  yt.play('Amber Road');
  yt.mark('Amber Road');
  openRoom();
  assert.equal(row(), '[A]BC');
  yt.play('Blue Harbour');
  room.update(readTrack());
  assert.equal(row(), 'A[B]CD');
  yt.mark('Blue Harbour');
  room.update(readTrack());
  assert.equal(row(), 'A[B]CD');
});

test('a song’s cover is never the one before, or blank, however long the large picture takes', () => {
  const yt = songs();
  yt.play('Amber Road');
  yt.mark('Amber Road');
  openRoom('flat');
  yt.load(art('Amber Road', 1200));
  assert.equal(current(), 'A 1200');
  yt.play('Blue Harbour');
  yt.mark('Blue Harbour');
  room.update(readTrack());
  assert.equal(current(), 'B 226');
  // Late, for a song that has gone.
  yt.load(art('Amber Road', 1200));
  assert.equal(current(), 'B 226');
  yt.load(art('Blue Harbour', 1200));
  assert.equal(current(), 'B 1200');
});
