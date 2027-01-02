import { artAtSize, formatSpan, formatTime } from '../shared/art.ts';
import type { Covers } from '../shared/settings.ts';
import { spring } from '../shared/spring.ts';
import { Backdrop } from './backdrop.ts';
import { Deck, type DeckKey } from './deck.ts';
import { cssUrl, h, holdFocus, icon, ICONS, isTypingTarget } from './dom.ts';
import { LiveLine } from './live-line.ts';
import { LyricsView, type LyricsStore, type SaveReadings } from './lyrics.ts';
import type { Practice } from './practice.ts';
import { calm } from './sung-line.ts';
import { isPlaying, like, likeState, playEntry, press, readQueue, readTrack, seek, songTime, type QueueEntry, type Track } from './track.ts';
import type { Wallpaper } from './visuals/wallpaper.ts';

/** The controls step back after this long without a touch, while music plays. */
const IDLE_MS = 3500;
/** Covers each side of the current one. */
const REACH = 2;
const QUEUE_ROWS = 40;
/** The speeds the Room's own button steps through; the rest are in the command bar. */
const QUICK_SPEEDS = [1, 1.25, 1.5, 0.75];
/** A song change this soon after Previous is taken to be going back. */
const BACK_MS = 2500;
/** The cover on its way between its place among the others and its place beside the words. */
const CARRY = spring(120, 19);

interface Slot {
  key: string;
  art: string | null;
  title: string;
  /** Places from the current song: 0 is playing, -1 just played. */
  d: number;
  entry?: QueueEntry;
}

/**
 * The Listening Room: a full-window now-playing view Verglas draws itself. Covers from the queue stand in a 3D row
 * around the current one with the line being sung under them, and the controls drive YouTube Music's own buttons.
 * Lyrics mode sets the cover beside the whole song's words.
 */
export class Room {
  private root: HTMLElement | null = null;
  private els!: {
    stage: HTMLElement;
    flow: HTMLElement;
    queue: HTMLElement;
  };
  private readonly deck: Deck;
  private readonly line: LiveLine;
  private lyricsView: LyricsView | null = null;
  private lyricsOn = false;
  private lyricsMode = false;
  private queueShown = false;
  private readonly backdrop = new Backdrop({ class: 'verglas-room-bg' });
  private covers: Covers = 'tilt';
  /** Covers on stage by song, so a song change glides them along instead of redrawing them. */
  private readonly onStage = new Map<string, HTMLElement>();
  private readonly slots = new WeakMap<HTMLElement, Slot>();
  private lastFocus: Element | null = null;
  private release: (() => void) | null = null;
  private wentBack = -Infinity;
  private idleTimer = 0;
  private carried: Animation | null = null;
  private wake: WakeLockSentinel | null = null;
  private wakeAsked = false;
  /** True from open() until close(). The is-open class trails it by a frame for the fade-in. */
  private shown = false;

  constructor(
    private readonly lyrics: LyricsStore,
    private readonly saveReadings: SaveReadings,
    private readonly practice: Practice,
    private readonly wallpaper: Wallpaper,
    private readonly showKeys: () => void,
  ) {
    this.deck = new Deck(
      {
        play: () => press('play'),
        prev: () => {
          this.wentBack = performance.now();
          press('prev');
        },
        next: () => press('next'),
        like: () => {
          this.deck.expectLike();
          like();
        },
        section: () => this.practice.mark(),
        speed: () => {
          const i = QUICK_SPEEDS.indexOf(this.practice.speed);
          this.practice.setSpeed(QUICK_SPEEDS[(i + 1) % QUICK_SPEEDS.length]);
        },
        mute: () => this.deck.volume.mute(),
        lyrics: () => this.setLyricsMode(!this.lyricsMode),
        queue: () => this.setQueueShown(!this.queueShown),
        screen: () => this.toggleScreen(),
      },
      (seconds) => (this.lyricsOn ? this.lyrics.wordsAt(seconds) : ''),
    );
    this.line = new LiveLine(lyrics, (now) => this.root?.classList.toggle('has-line', !!now));
    // On the window, not the document: YouTube Music plays and pauses on Space from the document itself, in the same
    // phase, where stopping the event would come too late and one press would count twice.
    window.addEventListener('keydown', (e) => this.onKey(e), true);
    document.addEventListener('play', () => this.playState(), true);
    document.addEventListener('pause', () => this.playState(), true);
    document.addEventListener('fullscreenchange', () => this.screenState());
    document.addEventListener('visibilitychange', () => this.keepAwake());
  }

  get isOpen(): boolean {
    return this.shown;
  }

  setCovers(c: Covers): void {
    this.covers = c;
    if (this.root) {
      this.root.dataset.covers = c;
      if (this.isOpen) this.renderFlow();
    }
  }

  toggle(): void {
    if (this.isOpen) this.close();
    else this.open();
  }

  /** Show or hide lyrics mode; it's only offered while lyrics are turned on. */
  setLyricsEnabled(on: boolean): void {
    this.lyricsOn = on;
    if (!on) this.setLyricsMode(false);
    this.deck.setOffered('lyrics', on);
    this.syncLine();
  }

  /** The single line under the covers, for when the whole song's words aren't on show. */
  private syncLine(): void {
    this.line.setOn(this.shown && this.lyricsOn && !this.lyricsMode);
  }

  setLyricsMode(on: boolean): void {
    this.lyricsMode = on && this.lyricsOn;
    this.deck.setPressed('lyrics', this.lyricsMode);
    this.syncLine();
    if (!this.root) return;
    const turned = this.root.classList.contains('is-lyrics') !== this.lyricsMode;
    const from = turned && this.isOpen ? this.els.flow.getBoundingClientRect() : null;
    this.root.classList.toggle('is-lyrics', this.lyricsMode);
    if (this.lyricsMode) {
      this.lyricsView ??= new LyricsView(this.lyrics, this.saveReadings);
      if (!this.lyricsView.el.isConnected) this.els.stage.append(this.lyricsView.el);
    }
    if (this.isOpen) this.renderFlow();
    if (from) this.carry(from);
  }

  /** The cover is already in its new place; this draws it travelling there from `from`, with the words coming in beside it. */
  private carry(from: DOMRect): void {
    this.carried?.cancel();
    const to = this.els.flow.getBoundingClientRect();
    if (calm() || !from.width || !to.width) return;
    const x = from.left + from.width / 2 - (to.left + to.width / 2);
    const y = from.top + from.height / 2 - (to.top + to.height / 2);
    this.carried = this.els.flow.animate({ translate: [`${x}px ${y}px`, '0 0'], scale: [String(from.width / to.width), '1'] }, { duration: CARRY.ms, easing: CARRY.easing });
    if (this.lyricsMode) this.lyricsView?.el.animate({ opacity: [0, 1], translate: ['48px 0', '0 0'] }, { duration: CARRY.ms, easing: CARRY.easing, delay: 90, fill: 'backwards' });
  }

  private setQueueShown(on: boolean): void {
    this.queueShown = on;
    this.root?.classList.toggle('is-queue', on);
    this.deck.setPressed('queue', on);
    this.els.queue.inert = !on;
    if (on) this.renderQueue();
  }

  open(mode?: 'lyrics'): void {
    this.build();
    this.setLyricsMode(mode === 'lyrics' || this.lyricsMode);
    const root = this.root!;
    if (!this.shown) {
      this.lastFocus = document.activeElement;
      this.release = holdFocus(root);
    }
    this.shown = true;
    root.hidden = false;
    this.deck.seek.setOn(true);
    this.deck.volume.follow();
    this.syncLine();
    this.update(readTrack());
    this.practiceState();
    this.likeState();
    document.documentElement.classList.add('verglas-room-open');
    requestAnimationFrame(() => root.classList.add('is-open'));
    this.wallpaper.setRoomOpen(true);
    this.stir();
    // The room itself, not one of its buttons: Space should play and pause straight away.
    root.focus({ preventScroll: true });
  }

  close(): void {
    if (!this.root || !this.isOpen) return;
    const root = this.root;
    this.shown = false;
    window.clearTimeout(this.idleTimer);
    root.classList.remove('is-open', 'is-idle');
    document.documentElement.classList.remove('verglas-room-open');
    if (document.fullscreenElement) void document.exitFullscreen();
    window.setTimeout(() => {
      if (this.shown) return;
      root.hidden = true;
      this.deck.seek.setOn(false);
      this.syncLine();
      // Only now, so the picture doesn't leave while the room is still fading out.
      this.wallpaper.setRoomOpen(false);
    }, 420);
    this.release?.();
    this.release = null;
    if (this.lastFocus instanceof HTMLElement) this.lastFocus.focus({ preventScroll: true });
  }

  /** Called on every track change, open or not. */
  update(track: Track | null): void {
    if (!this.root) return;
    const back = performance.now() - this.wentBack < BACK_MS;
    this.deck.setTrack(track?.title || 'Nothing playing', [track?.artist, track?.album].filter(Boolean).join(' · ') || 'Play something on YouTube Music', back ? -1 : 1);
    this.backdrop.set(track?.art ?? null);
    if (this.isOpen) {
      this.renderFlow();
      // The queue marks the new row as selected a beat after the bar changes.
      window.setTimeout(() => {
        if (!this.isOpen) return;
        this.renderFlow();
        this.renderQueue();
      }, 900);
    }
    this.playState();
  }

  /** Called when the bar changes for any reason; the like button is part of it. */
  likeState(): void {
    if (this.isOpen) this.deck.setLiked(likeState());
  }

  /** Called when the speed or the looping section changes. */
  practiceState(): void {
    if (!this.isOpen) return;
    this.deck.setSection(this.practice.loop);
    this.deck.setSpeed(this.practice.speed);
  }

  private build(): void {
    if (this.root) return;
    const round = (label: string, face: string, onClick: () => void) => {
      const b = h('button', { class: 'verglas-key is-round', type: 'button', 'aria-label': label, title: label }, icon(face));
      b.addEventListener('click', onClick);
      return b;
    };
    const flow = h('div', { class: 'verglas-flow' });
    const stage = h('div', { class: 'verglas-stage' }, flow);
    const queue = h('aside', { class: 'verglas-room-queue', 'aria-label': 'Up next', inert: true });
    const line = h('button', { class: 'verglas-room-line', type: 'button', 'aria-label': 'Show all the lyrics', title: 'All the lyrics (L)' }, this.line.el);
    line.addEventListener('click', () => this.setLyricsMode(true));

    const root = h(
      'div',
      { id: 'verglas-room', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Listening Room', tabindex: -1, hidden: true },
      this.backdrop.el,
      this.wallpaper.roomHost,
      h('div', { class: 'verglas-room-shade' }),
      h(
        'header',
        { class: 'verglas-room-top' },
        round('Close Listening Room (Esc)', ICONS.close, () => this.close()),
        h('span', { class: 'verglas-room-label' }, 'Listening Room · Verglas by Apurva'),
        round('Keyboard shortcuts (I)', ICONS.info, () => this.showKeys()),
      ),
      stage,
      line,
      queue,
      this.deck.el,
    );
    root.dataset.covers = this.covers;
    flow.addEventListener('pointermove', (e) => this.leanCover(e));
    flow.addEventListener('pointerleave', () => this.leanCover(null));
    flow.addEventListener('click', (e) => {
      const cover = e.target instanceof Element ? e.target.closest<HTMLElement>('.verglas-cover') : null;
      const slot = cover && this.slots.get(cover);
      if (!slot) return;
      if (slot.d === 0) press('play');
      else if (slot.entry) playEntry(slot.entry);
    });
    for (const e of ['pointermove', 'pointerdown', 'wheel']) root.addEventListener(e, () => this.stir(), { passive: true });
    // A mouse click leaves no button in charge of the keyboard, so Space still plays and pauses after one.
    root.addEventListener('click', (e) => {
      if (e.detail && this.shown) root.focus({ preventScroll: true });
    });
    document.body.append(root);
    this.root = root;
    this.els = { stage, flow, queue };
    this.setLyricsMode(this.lyricsMode);
  }

  /* ---- Cover flow ---- */

  private slotsNow(): Slot[] {
    const track = readTrack();
    const { items, current } = readQueue();
    const times = new Map<string, number>();
    const slots: Slot[] = [];
    // In lyrics mode the current cover stands alone beside the words.
    const reach = this.covers === 'flat' || this.lyricsMode ? 0 : REACH;
    if (current >= 0) {
      for (let d = -reach; d <= reach; d++) {
        const it = items[current + d];
        if (!it) continue;
        // The same song can be queued twice in a row; number the repeats so each keeps its own cover.
        const name = `${it.title}\u0000${it.artist}`;
        const n = (times.get(name) ?? 0) + 1;
        times.set(name, n);
        slots.push({ key: `${name}\u0000${n}`, art: d === 0 && track?.art ? track.art : it.art, title: it.title, d, entry: it });
      }
    }
    if (!slots.some((s) => s.d === 0)) slots.push({ key: `${track?.title ?? ''}\u0000solo`, art: track?.art ?? null, title: track?.title ?? '', d: 0 });
    return slots;
  }

  private place(el: HTMLElement, d: number): void {
    const side = Math.sign(d);
    const dist = Math.abs(d);
    el.style.transform = d === 0 ? 'translateZ(40px)' : `translateX(${side * (58 + (dist - 1) * 34)}%) translateZ(${-140 * dist}px) rotateY(${-side * 50}deg)`;
    el.style.zIndex = String(10 - dist);
    el.style.setProperty('--verglas-dim', String(dist * 0.28));
  }

  private renderFlow(): void {
    const slots = this.slotsNow();
    const keep = new Set(slots.map((s) => s.key));
    for (const [key, el] of this.onStage) {
      if (keep.has(key)) continue;
      this.onStage.delete(key);
      const was = this.slots.get(el)?.d ?? 0;
      this.place(el, was <= 0 ? -REACH - 1 : REACH + 1);
      el.classList.add('is-away');
      el.inert = true;
      window.setTimeout(() => el.remove(), 700);
    }
    for (const s of slots) {
      let el = this.onStage.get(s.key);
      if (!el) {
        el = h('button', { type: 'button', class: 'verglas-cover' }, h('span', { class: 'verglas-sleeve' }, h('img', { alt: '', draggable: 'false', decoding: 'async' })));
        this.els.flow.append(el);
        // It arrives from further along the row. Reading a size makes the browser start from there.
        if (this.onStage.size && s.d !== 0) {
          this.place(el, s.d + Math.sign(s.d));
          el.classList.add('is-away');
          void el.offsetWidth;
          el.classList.remove('is-away');
        }
        this.onStage.set(s.key, el);
      }
      this.dress(el, s);
      this.place(el, s.d);
    }
  }

  private dress(el: HTMLElement, s: Slot): void {
    const isCur = s.d === 0;
    this.slots.set(el, s);
    el.classList.toggle('is-current', isCur);
    el.setAttribute('aria-label', isCur ? 'Play or pause' : `Play ${s.title}`);
    el.tabIndex = isCur ? 0 : -1;
    if (!isCur) el.querySelector<HTMLElement>('.verglas-sleeve')!.style.transform = '';
    const img = el.querySelector('img')!;
    const want = s.art ? artAtSize(s.art, isCur ? 1200 : 400) : '';
    if (!s.art) img.removeAttribute('src');
    else if (img.dataset.want !== want) {
      // The size the backdrop uses, so it's here already. It stands in until the sharp one has loaded, and for good if that
      // never comes, unless the cover already has this song's picture in another size.
      const small = artAtSize(s.art, 226);
      if (artAtSize(img.src, 226) !== small) img.src = small;
      const next = new Image();
      next.onload = () => {
        if (img.dataset.want === want) img.src = want;
      };
      next.src = want;
    }
    img.dataset.want = want;
    const disc = el.querySelector('.verglas-disc');
    if (isCur && this.covers === 'vinyl') {
      if (!disc) el.prepend(this.disc(s.art));
    } else disc?.remove();
  }

  /** A record that slides out of the sleeve; its label is the cover art, so the spin is visible. */
  private disc(art: string | null): HTMLElement {
    const disc = h('span', { class: 'verglas-disc', 'aria-hidden': 'true' }, h('span', { class: 'verglas-disc-spin' }));
    if (art) disc.style.setProperty('--verglas-label', cssUrl(artAtSize(art, 300)));
    return disc;
  }

  private leanCover(e: PointerEvent | null): void {
    if (this.covers === 'flat') return;
    const sleeve = this.els.flow.querySelector<HTMLElement>('.verglas-cover.is-current .verglas-sleeve');
    if (!sleeve) return;
    if (!e || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      sleeve.style.transform = '';
      return;
    }
    const r = sleeve.getBoundingClientRect();
    const px = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    const py = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
    sleeve.style.transform = `rotateX(${((0.5 - py) * 10).toFixed(2)}deg) rotateY(${((px - 0.5) * 14).toFixed(2)}deg)`;
    sleeve.style.setProperty('--verglas-gx', `${(px * 100).toFixed(1)}%`);
    sleeve.style.setProperty('--verglas-gy', `${(py * 100).toFixed(1)}%`);
  }

  /* ---- Up next ---- */

  private renderQueue(): void {
    if (!this.queueShown) return;
    const { items, current } = readQueue();
    const rest = items.slice(current + 1);
    const seconds = rest.reduce((s, q) => s + q.duration, 0);
    const count = `${rest.length} ${rest.length === 1 ? 'song' : 'songs'}${seconds ? `, ${formatSpan(seconds)}` : ''}`;
    this.els.queue.replaceChildren(
      h('header', {}, h('h3', {}, 'Up next'), h('span', {}, rest.length ? count : 'Nothing queued')),
      h(
        'div',
        { class: 'verglas-room-rows' },
        ...rest.slice(0, QUEUE_ROWS).map((q) => {
          const img = h('img', { alt: '', loading: 'lazy', decoding: 'async' });
          if (q.art) img.src = artAtSize(q.art, 120);
          const row = h(
            'button',
            { type: 'button', 'aria-label': `Play ${q.title} by ${q.artist}` },
            img,
            h('span', { class: 'verglas-peek-text' }, h('strong', {}, q.title), h('span', {}, q.artist)),
            h('span', { class: 'verglas-time' }, q.duration ? formatTime(q.duration) : ''),
          );
          row.addEventListener('click', () => playEntry(q));
          return row;
        }),
      ),
    );
  }

  /* ---- Playing, full screen ---- */

  private playState(): void {
    if (!this.root) return;
    const playing = isPlaying();
    this.root.classList.toggle('is-playing', playing);
    this.deck.setPlaying(playing);
    if (this.isOpen) this.stir();
    this.keepAwake();
  }

  /** Something moved: bring the controls back, and let them go again once it's quiet. */
  private stir(): void {
    if (!this.root || !this.isOpen) return;
    this.root.classList.remove('is-idle');
    window.clearTimeout(this.idleTimer);
    this.idleTimer = window.setTimeout(() => {
      const busy = this.root?.querySelector('.verglas-deck:hover, .verglas-room-top:hover, .verglas-room-queue:hover, :focus-visible');
      if (this.isOpen && isPlaying() && !busy && !this.deck.seek.isHeld && !this.deck.volume.isHeld) this.root?.classList.add('is-idle');
    }, IDLE_MS);
  }

  private toggleScreen(): void {
    // The whole page rather than the room, so Verglas's other layers still show above it.
    const change = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
    change.catch((err: unknown) => console.warn('Verglas: could not change full screen', err));
  }

  private screenState(): void {
    if (!this.root) return;
    this.deck.setScreen(!!document.fullscreenElement);
    this.keepAwake();
  }

  /** In full screen with music playing, the display stays on. */
  private keepAwake(): void {
    const wanted = () => this.isOpen && isPlaying() && !!document.fullscreenElement && !document.hidden;
    if (!wanted()) {
      void this.wake?.release();
      this.wake = null;
      return;
    }
    if (this.wakeAsked || (this.wake && !this.wake.released) || !navigator.wakeLock) return;
    this.wakeAsked = true;
    navigator.wakeLock
      .request('screen')
      .then((w) => {
        // Full screen may have ended while Chrome was answering.
        if (wanted()) this.wake = w;
        else void w.release();
      })
      .catch((err: unknown) => console.warn('Verglas: the screen may dim while music plays', err))
      .finally(() => (this.wakeAsked = false));
  }

  private onKey(e: KeyboardEvent): void {
    const { seek: bar, volume } = this.deck;
    if (isTypingTarget(e.target) && !bar.owns(e.target) && !volume.owns(e.target)) return;
    if (e.altKey && e.shiftKey && e.code === 'KeyL' && document.documentElement.classList.contains('verglas-on')) {
      e.preventDefault();
      e.stopPropagation();
      this.toggle();
      return;
    }
    if (!this.isOpen || !(e.target === document.body || this.root?.contains(e.target as Node | null))) return;
    this.stir();
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const target = e.target as HTMLElement;
    // The seek bar owns the arrows, and a list with the focus scrolls with them. Space plays and pauses wherever the focus is;
    // Enter presses a focused button.
    if (e.code.startsWith('Arrow') && bar.owns(target)) return void e.stopPropagation();
    if (/^Arrow(Up|Down)$/.test(e.code) && target.closest('.verglas-room-rows, .verglas-lyrics')) return;
    const nudge = (s: number) => seek(songTime() + s);
    // A key does what the button does, and the button shows it.
    const tap = (k: DeckKey) => this.deck.press(k, true);
    const keys: Record<string, () => void> = {
      Escape: () => (this.queueShown ? this.setQueueShown(false) : this.close()),
      // Held down, Space repeats; only the press itself counts.
      Space: () => e.repeat || tap('play'),
      ArrowUp: () => volume.nudge(e.shiftKey ? 1 : 5),
      ArrowDown: () => volume.nudge(e.shiftKey ? -1 : -5),
      KeyM: () => e.repeat || tap('mute'),
      ArrowLeft: () => (e.shiftKey ? nudge(-5) : tap('prev')),
      ArrowRight: () => (e.shiftKey ? nudge(5) : tap('next')),
      KeyL: () => this.lyricsOn && tap('lyrics'),
      KeyQ: () => tap('queue'),
      KeyF: () => tap('screen'),
      KeyI: () => this.showKeys(),
    };
    // On the fader itself, left and right are volume too, as on any slider.
    const fn = keys[volume.owns(target) ? e.code.replace('ArrowLeft', 'ArrowDown').replace('ArrowRight', 'ArrowUp') : e.code];
    if (fn) {
      // Keep YouTube Music's own shortcuts from also firing under the room.
      e.preventDefault();
      e.stopPropagation();
      fn();
    }
  }
}
