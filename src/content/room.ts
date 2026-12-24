import { artAtSize, formatSpan, formatTime } from '../shared/art.ts';
import { formatSpeed } from '../shared/practice.ts';
import type { Covers } from '../shared/settings.ts';
import { Backdrop } from './backdrop.ts';
import { altShift } from './commands.ts';
import { cssUrl, h, holdFocus, icon, ICONS, isTypingTarget } from './dom.ts';
import { LyricsView, type LyricsStore, type SaveReadings } from './lyrics.ts';
import type { Practice } from './practice.ts';
import { isPlaying, like, likeState, media, playEntry, press, readQueue, readTrack, seek, songLength, type QueueEntry, type Track } from './track.ts';
import { Visualizer } from './visualizer.ts';

/** The controls step back after this long without a touch, while music plays. */
const IDLE_MS = 3500;
/** Covers each side of the current one. */
const REACH = 2;
const QUEUE_ROWS = 40;
/** The speeds the Room's own button steps through; the rest are in the command bar. */
const QUICK_SPEEDS = [1, 1.25, 1.5, 0.75];

interface Slot {
  key: string;
  art: string | null;
  title: string;
  /** Places from the current song: 0 is playing, -1 just played. */
  d: number;
  entry?: QueueEntry;
}

/**
 * The Listening Room: a full-window now-playing view Frost draws itself.
 * Covers from the queue stand in a 3D row around the current one, and the
 * controls drive YouTube Music's own buttons. Lyrics mode sets the cover
 * beside synced lyrics.
 */
export class Room {
  private root: HTMLElement | null = null;
  private els!: {
    flow: HTMLElement;
    title: HTMLElement;
    sub: HTMLElement;
    now: HTMLElement;
    total: HTMLElement;
    bar: HTMLInputElement;
    play: HTMLButtonElement;
    like: HTMLButtonElement;
    loop: HTMLButtonElement;
    speed: HTMLButtonElement;
    screen: HTMLButtonElement;
    lyricsBtn: HTMLButtonElement;
    queueBtn: HTMLButtonElement;
    queue: HTMLElement;
    keys: HTMLElement;
  };
  private lyricsView: LyricsView | null = null;
  private lyricsOn = false;
  private lyricsMode = false;
  private queueShown = false;
  private readonly backdrop = new Backdrop({ class: 'frost-room-bg' });
  private readonly viz = new Visualizer();
  private covers: Covers = 'tilt';
  /** Covers on stage by song, so a song change glides them along instead of redrawing them. */
  private readonly onStage = new Map<string, HTMLElement>();
  private readonly slots = new WeakMap<HTMLElement, Slot>();
  private lastFocus: Element | null = null;
  private release: (() => void) | null = null;
  private scrubbing = false;
  private idleTimer = 0;
  private wake: WakeLockSentinel | null = null;
  private wakeAsked = false;
  /** True from open() until close(). The is-open class trails it by a frame for the fade-in. */
  private shown = false;

  constructor(
    private readonly lyrics: LyricsStore,
    private readonly saveReadings: SaveReadings,
    private readonly practice: Practice,
  ) {
    document.addEventListener('keydown', (e) => this.onKey(e), true);
    document.addEventListener('timeupdate', () => this.progress(), true);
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

  setVisualizer(on: boolean): void {
    this.viz.setEnabled(on);
  }

  /** Show or hide lyrics mode; it's only offered while lyrics are turned on. */
  setLyricsEnabled(on: boolean): void {
    this.lyricsOn = on;
    if (!on) this.setLyricsMode(false);
    if (this.root) {
      this.els.lyricsBtn.hidden = !on;
      this.els.keys.textContent = this.keysHint();
    }
  }

  setLyricsMode(on: boolean): void {
    this.lyricsMode = on && this.lyricsOn;
    if (!this.root) return;
    this.root.classList.toggle('is-lyrics', this.lyricsMode);
    this.els.lyricsBtn.setAttribute('aria-pressed', String(this.lyricsMode));
    if (this.lyricsMode) {
      this.lyricsView ??= new LyricsView(this.lyrics, this.saveReadings);
      if (!this.lyricsView.el.isConnected) this.root.querySelector('.frost-stage')!.append(this.lyricsView.el);
    }
    if (this.isOpen) this.renderFlow();
  }

  private setQueueShown(on: boolean): void {
    this.queueShown = on;
    this.root?.classList.toggle('is-queue', on);
    this.els.queueBtn.setAttribute('aria-pressed', String(on));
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
    this.update(readTrack());
    this.practiceState();
    this.likeState();
    document.documentElement.classList.add('frost-room-open');
    requestAnimationFrame(() => root.classList.add('is-open'));
    this.viz.setVisible(true);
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
    document.documentElement.classList.remove('frost-room-open');
    this.viz.setVisible(false);
    if (document.fullscreenElement) void document.exitFullscreen();
    window.setTimeout(() => {
      if (!this.shown) root.hidden = true;
    }, 420);
    this.release?.();
    this.release = null;
    if (this.lastFocus instanceof HTMLElement) this.lastFocus.focus({ preventScroll: true });
  }

  /** Called on every track change, open or not. */
  update(track: Track | null): void {
    if (!this.root) return;
    const line = (el: HTMLElement, text: string) => {
      // A fresh span replays the rise-in, but only when the words changed.
      if (el.textContent !== text) el.replaceChildren(h('span', {}, text));
    };
    line(this.els.title, track?.title || 'Nothing playing');
    line(this.els.sub, [track?.artist, track?.album].filter(Boolean).join(' · ') || 'Play something on YouTube Music');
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
    this.progress();
    this.playState();
  }

  /** Called when the bar changes for any reason; the like button is part of it. */
  likeState(): void {
    if (!this.root || !this.isOpen) return;
    const liked = likeState();
    const b = this.els.like;
    b.disabled = liked === null;
    if (b.getAttribute('aria-pressed') === String(!!liked)) return;
    b.setAttribute('aria-pressed', String(!!liked));
    b.replaceChildren(icon(liked ? ICONS.liked : ICONS.like));
    b.title = liked ? 'Remove like' : 'Like';
  }

  /** Called when the speed or the looping section changes. */
  practiceState(): void {
    if (!this.root) return;
    const { loop, speed } = this.practice;
    const { a, b } = loop;
    const d = songLength();
    const btn = this.els.loop;
    btn.setAttribute('aria-pressed', String(a !== null));
    btn.classList.toggle('is-waiting', a !== null && b === null);
    btn.title = `${a === null ? 'Repeat a section: press at its start' : b === null ? 'Now press at its end' : 'Stop repeating'} (${altShift('R')})`;
    btn.setAttribute('aria-label', btn.title);
    const bar = this.els.bar;
    bar.classList.toggle('has-loop', a !== null && d > 0);
    if (a !== null && d) {
      bar.style.setProperty('--from', `${(a / d) * 100}%`);
      bar.style.setProperty('--to', `${((b ?? a) / d) * 100}%`);
    }
    this.els.speed.textContent = formatSpeed(speed);
    this.els.speed.setAttribute('aria-label', `Speed: ${formatSpeed(speed)}. Change speed`);
    this.els.speed.classList.toggle('is-set', speed !== 1);
  }

  private build(): void {
    if (this.root) return;
    const btn = (cls: string, label: string, face: string | null, onClick: () => void) => {
      const b = h('button', { class: cls, type: 'button', 'aria-label': label, title: label }, face && icon(face));
      b.addEventListener('click', onClick);
      return b;
    };
    const pill = (label: string, key: string, face: string, onClick: () => void) => {
      const b = h('button', { class: 'frost-room-pill', type: 'button', 'aria-pressed': 'false', title: `${label} (${key})` }, icon(face), h('span', {}, label));
      b.addEventListener('click', onClick);
      return b;
    };
    const flow = h('div', { class: 'frost-flow' });
    const title = h('h2', { class: 'frost-room-title' });
    const sub = h('p', { class: 'frost-room-sub' });
    const now = h('span', { class: 'frost-time' }, '0:00');
    const total = h('span', { class: 'frost-time' }, '0:00');
    const bar = h('input', { class: 'frost-track-bar', type: 'range', min: 0, max: 1000, step: 1, value: 0, 'aria-label': 'Seek' });
    bar.addEventListener('input', () => {
      this.scrubbing = true;
      const t = (Number(bar.value) / 1000) * songLength();
      now.textContent = formatTime(t);
      bar.style.setProperty('--fill', `${Number(bar.value) / 10}%`);
      bar.setAttribute('aria-valuetext', formatTime(t));
    });
    bar.addEventListener('change', () => {
      seek((Number(bar.value) / 1000) * songLength());
      this.scrubbing = false;
    });
    const play = btn('frost-ctl frost-ctl-play', 'Play', ICONS.play, () => press('play'));
    const likeBtn = btn('frost-ctl frost-ctl-small', 'Like', ICONS.like, () => like());
    likeBtn.setAttribute('aria-pressed', 'false');
    const loop = btn('frost-ctl frost-ctl-small', 'Repeat a section', ICONS.loop, () => this.practice.mark());
    const speed = btn('frost-ctl frost-ctl-small frost-ctl-speed', 'Speed', null, () => {
      const i = QUICK_SPEEDS.indexOf(this.practice.speed);
      this.practice.setSpeed(QUICK_SPEEDS[(i + 1) % QUICK_SPEEDS.length]);
    });
    const screen = btn('frost-ctl frost-ctl-small', 'Full screen (F)', ICONS.expand, () => this.toggleScreen());
    const lyricsBtn = pill('Lyrics', 'L', ICONS.lyrics, () => this.setLyricsMode(!this.lyricsMode));
    lyricsBtn.hidden = !this.lyricsOn;
    const queueBtn = pill('Up next', 'Q', ICONS.queue, () => this.setQueueShown(!this.queueShown));
    const keys = h('span', { class: 'frost-room-keys' }, this.keysHint());
    const queue = h('aside', { class: 'frost-room-queue', 'aria-label': 'Up next', inert: true });

    const root = h(
      'div',
      { id: 'frost-room', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Listening Room', tabindex: -1, hidden: true },
      this.backdrop.el,
      h('div', { class: 'frost-room-shade' }),
      this.viz.el,
      h(
        'header',
        { class: 'frost-room-top' },
        btn('frost-room-close', 'Close Listening Room (Esc)', ICONS.close, () => this.close()),
        h('span', { class: 'frost-room-label' }, 'Listening Room · Frost by Apurva'),
        keys,
        lyricsBtn,
        queueBtn,
      ),
      h('div', { class: 'frost-stage' }, flow),
      queue,
      h(
        'footer',
        { class: 'frost-room-dock' },
        h('div', { class: 'frost-room-meta' }, title, sub),
        h('div', { class: 'frost-track' }, now, bar, total),
        h(
          'div',
          { class: 'frost-ctls' },
          likeBtn,
          loop,
          btn('frost-ctl', 'Previous', ICONS.prev, () => press('prev')),
          play,
          btn('frost-ctl', 'Next', ICONS.next, () => press('next')),
          speed,
          screen,
        ),
      ),
    );
    root.dataset.covers = this.covers;
    flow.addEventListener('pointermove', (e) => this.leanCover(e));
    flow.addEventListener('pointerleave', () => this.leanCover(null));
    flow.addEventListener('click', (e) => {
      const cover = e.target instanceof Element ? e.target.closest<HTMLElement>('.frost-cover') : null;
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
    this.els = { flow, title, sub, now, total, bar, play, like: likeBtn, loop, speed, screen, lyricsBtn, queueBtn, queue, keys };
    this.setLyricsMode(this.lyricsMode);
  }

  private keysHint(): string {
    return `Space play · ← → skip${this.lyricsOn ? ' · L lyrics' : ''} · Q up next · F full screen`;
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
    el.style.setProperty('--frost-dim', String(dist * 0.28));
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
        el = h('button', { type: 'button', class: 'frost-cover' }, h('span', { class: 'frost-sleeve' }, h('img', { alt: '', draggable: 'false', decoding: 'async' })));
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
    if (!isCur) el.querySelector<HTMLElement>('.frost-sleeve')!.style.transform = '';
    const img = el.querySelector('img')!;
    const want = s.art ? artAtSize(s.art, isCur ? 1200 : 400) : '';
    if (!want) img.removeAttribute('src');
    else if (!img.src) img.src = want;
    else if (img.src !== want && img.dataset.want !== want) {
      // Swap to the sharper picture only once it has loaded, so the cover never blinks.
      const next = new Image();
      next.onload = () => {
        if (img.dataset.want === want) img.src = want;
      };
      next.src = want;
    }
    img.dataset.want = want;
    const disc = el.querySelector('.frost-disc');
    if (isCur && this.covers === 'vinyl') {
      if (!disc) el.prepend(this.disc(s.art));
    } else disc?.remove();
  }

  /** A record that slides out of the sleeve; its label is the cover art, so the spin is visible. */
  private disc(art: string | null): HTMLElement {
    const disc = h('span', { class: 'frost-disc', 'aria-hidden': 'true' }, h('span', { class: 'frost-disc-spin' }));
    if (art) disc.style.setProperty('--frost-label', cssUrl(artAtSize(art, 300)));
    return disc;
  }

  private leanCover(e: PointerEvent | null): void {
    if (this.covers === 'flat') return;
    const sleeve = this.els.flow.querySelector<HTMLElement>('.frost-cover.is-current .frost-sleeve');
    if (!sleeve) return;
    if (!e || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      sleeve.style.transform = '';
      return;
    }
    const r = sleeve.getBoundingClientRect();
    const px = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    const py = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
    sleeve.style.transform = `rotateX(${((0.5 - py) * 10).toFixed(2)}deg) rotateY(${((px - 0.5) * 14).toFixed(2)}deg)`;
    sleeve.style.setProperty('--frost-gx', `${(px * 100).toFixed(1)}%`);
    sleeve.style.setProperty('--frost-gy', `${(py * 100).toFixed(1)}%`);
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
        { class: 'frost-room-rows' },
        ...rest.slice(0, QUEUE_ROWS).map((q) => {
          const img = h('img', { alt: '', loading: 'lazy', decoding: 'async' });
          if (q.art) img.src = artAtSize(q.art, 120);
          const row = h(
            'button',
            { type: 'button', 'aria-label': `Play ${q.title} by ${q.artist}` },
            img,
            h('span', { class: 'frost-peek-text' }, h('strong', {}, q.title), h('span', {}, q.artist)),
            h('span', { class: 'frost-time' }, q.duration ? formatTime(q.duration) : ''),
          );
          row.addEventListener('click', () => playEntry(q));
          return row;
        }),
      ),
    );
  }

  /* ---- Time, playing, full screen ---- */

  private progress(): void {
    if (!this.root || !this.isOpen) return;
    const { now, total, bar } = this.els;
    const t = media()?.currentTime ?? 0;
    const d = songLength();
    total.textContent = formatTime(d);
    bar.disabled = !d;
    if (this.scrubbing) return;
    now.textContent = formatTime(t);
    bar.value = String(d ? Math.round((t / d) * 1000) : 0);
    bar.style.setProperty('--fill', `${d ? Math.min(100, (t / d) * 100) : 0}%`);
    bar.setAttribute('aria-valuetext', `${formatTime(t)} of ${formatTime(d)}`);
  }

  private playState(): void {
    if (!this.root) return;
    const playing = isPlaying();
    this.root.classList.toggle('is-playing', playing);
    const b = this.els.play;
    b.replaceChildren(icon(playing ? ICONS.pause : ICONS.play));
    b.setAttribute('aria-label', playing ? 'Pause' : 'Play');
    b.title = playing ? 'Pause' : 'Play';
    if (this.isOpen) this.stir();
    this.keepAwake();
  }

  /** Something moved: bring the controls back, and let them go again once it's quiet. */
  private stir(): void {
    if (!this.root || !this.isOpen) return;
    this.root.classList.remove('is-idle');
    window.clearTimeout(this.idleTimer);
    this.idleTimer = window.setTimeout(() => {
      const busy = this.root?.querySelector('.frost-room-dock:hover, .frost-room-top:hover, .frost-room-queue:hover, :focus-visible');
      if (this.isOpen && isPlaying() && !busy && !this.scrubbing) this.root?.classList.add('is-idle');
    }, IDLE_MS);
  }

  private toggleScreen(): void {
    // The whole page rather than the room, so Frost's other layers still show above it.
    const change = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
    change.catch((err: unknown) => console.warn('Frost: could not change full screen', err));
  }

  private screenState(): void {
    if (!this.root) return;
    const full = !!document.fullscreenElement;
    this.els.screen.replaceChildren(icon(full ? ICONS.shrink : ICONS.expand));
    this.els.screen.title = full ? 'Leave full screen (F)' : 'Full screen (F)';
    this.els.screen.setAttribute('aria-label', this.els.screen.title);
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
      .catch((err: unknown) => console.warn('Frost: the screen may dim while music plays', err))
      .finally(() => (this.wakeAsked = false));
  }

  private onKey(e: KeyboardEvent): void {
    if (isTypingTarget(e.target) && e.target !== this.els?.bar) return;
    if (e.altKey && e.shiftKey && e.code === 'KeyL') {
      e.preventDefault();
      e.stopPropagation();
      this.toggle();
      return;
    }
    if (!this.isOpen || !(e.target === document.body || this.root?.contains(e.target as Node | null))) return;
    this.stir();
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const target = e.target as HTMLElement;
    // A button reached by keyboard answers Space itself, and the seek bar owns the arrows.
    if (e.code === 'Space' && target.closest('button:focus-visible')) return void e.stopPropagation();
    if (e.code.startsWith('Arrow') && target === this.els.bar) return void e.stopPropagation();
    const nudge = (s: number) => seek((media()?.currentTime ?? 0) + s);
    const keys: Record<string, () => void> = {
      Escape: () => (this.queueShown ? this.setQueueShown(false) : this.close()),
      Space: () => press('play'),
      ArrowLeft: () => (e.shiftKey ? nudge(-5) : press('prev')),
      ArrowRight: () => (e.shiftKey ? nudge(5) : press('next')),
      KeyL: () => this.setLyricsMode(!this.lyricsMode),
      KeyQ: () => this.setQueueShown(!this.queueShown),
      KeyF: () => this.toggleScreen(),
    };
    const fn = keys[e.code];
    if (fn) {
      // Keep YouTube Music's own shortcuts from also firing under the room.
      e.preventDefault();
      e.stopPropagation();
      fn();
    }
  }
}
