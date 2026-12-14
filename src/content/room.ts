import { artAtSize, formatTime } from '../shared/art.ts';
import type { Covers } from '../shared/settings.ts';
import { cssUrl, h, icon, ICONS, isTypingTarget } from './dom.ts';
import { media, press, readQueue, readTrack, type Track } from './track.ts';
import type { Visualizer } from './viz.ts';

/**
 * The Listening Room: a full-window now-playing view Frost draws itself.
 * Covers from the queue stand in a 3D row around the current one, a ring
 * around the cover moves with the music, and the controls drive YouTube Music's own.
 */
export class Room {
  private root: HTMLElement | null = null;
  private els!: {
    bg: HTMLElement;
    flow: HTMLElement;
    ring: HTMLCanvasElement;
    title: HTMLElement;
    sub: HTMLElement;
    now: HTMLElement;
    total: HTMLElement;
    fill: HTMLElement;
    play: HTMLButtonElement;
  };
  private covers: Covers = 'tilt';
  private offViz: (() => void) | null = null;
  private lastFocus: Element | null = null;
  private ringPhase = 0;

  constructor(private viz: Visualizer) {
    document.addEventListener('keydown', (e) => this.onKey(e), true);
    document.addEventListener('timeupdate', () => this.progress(), true);
    document.addEventListener('play', () => this.playState(), true);
    document.addEventListener('pause', () => this.playState(), true);
  }

  get isOpen(): boolean {
    return !!this.root?.classList.contains('is-open');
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

  open(): void {
    this.build();
    const root = this.root!;
    this.lastFocus = document.activeElement;
    this.update(readTrack());
    root.hidden = false;
    document.documentElement.classList.add('frost-room-open');
    requestAnimationFrame(() => root.classList.add('is-open'));
    this.offViz = this.viz.add((data, level) => this.drawRing(data, level));
    this.drawRing(null, 0);
    root.querySelector<HTMLElement>('.frost-room-close')?.focus({ preventScroll: true });
  }

  close(): void {
    if (!this.root || !this.isOpen) return;
    const root = this.root;
    root.classList.remove('is-open');
    document.documentElement.classList.remove('frost-room-open');
    this.offViz?.();
    this.offViz = null;
    window.setTimeout(() => {
      if (!root.classList.contains('is-open')) root.hidden = true;
    }, 420);
    if (this.lastFocus instanceof HTMLElement) this.lastFocus.focus({ preventScroll: true });
  }

  /** Called on every track change, open or not. */
  update(track: Track | null): void {
    if (!this.root) return;
    const art = track?.art ? artAtSize(track.art, 1200) : null;
    this.els.title.textContent = track?.title || 'Nothing playing';
    this.els.sub.textContent = [track?.artist, track?.album].filter(Boolean).join(' · ') || 'Play something on YouTube Music';
    this.els.bg.style.backgroundImage = art ? cssUrl(artAtSize(art, 400)) : 'none';
    if (this.isOpen) {
      this.renderFlow();
      // The queue marks the new row as selected a beat after the bar changes.
      window.setTimeout(() => this.isOpen && this.renderFlow(), 900);
    }
    this.progress();
    this.playState();
  }

  private build(): void {
    if (this.root) return;
    const btn = (cls: string, label: string, path: string, onClick: () => void) => {
      const b = h('button', { class: cls, type: 'button', 'aria-label': label, title: label }, icon(path));
      b.addEventListener('click', onClick);
      return b;
    };
    const bg = h('div', { class: 'frost-room-bg' });
    const flow = h('div', { class: 'frost-flow' });
    const ring = h('canvas', { class: 'frost-ring', 'aria-hidden': 'true' });
    const title = h('h2', { class: 'frost-room-title' });
    const sub = h('p', { class: 'frost-room-sub' });
    const now = h('span', { class: 'frost-time' }, '0:00');
    const total = h('span', { class: 'frost-time' }, '0:00');
    const fill = h('div', { class: 'frost-track-fill' });
    const play = btn('frost-ctl frost-ctl-play', 'Play', ICONS.play, () => press('play'));

    const root = h(
      'div',
      { id: 'frost-room', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Listening Room', hidden: true },
      bg,
      h('div', { class: 'frost-room-shade' }),
      h(
        'header',
        { class: 'frost-room-top' },
        btn('frost-room-close', 'Close Listening Room (Esc)', ICONS.close, () => this.close()),
        h('span', { class: 'frost-room-label' }, 'Listening Room'),
        h('span', { class: 'frost-room-keys' }, 'Space play · ← → skip · Esc close'),
      ),
      h('div', { class: 'frost-stage' }, ring, flow),
      h(
        'footer',
        { class: 'frost-room-dock' },
        h('div', { class: 'frost-room-meta' }, title, sub),
        h('div', { class: 'frost-track' }, now, h('div', { class: 'frost-track-bar' }, fill), total),
        h(
          'div',
          { class: 'frost-ctls' },
          btn('frost-ctl', 'Previous', ICONS.prev, () => press('prev')),
          play,
          btn('frost-ctl', 'Next', ICONS.next, () => press('next')),
        ),
      ),
    );
    root.dataset.covers = this.covers;
    flow.addEventListener('pointermove', (e) => this.leanCover(e));
    flow.addEventListener('pointerleave', () => this.leanCover(null));
    document.body.append(root);
    this.root = root;
    this.els = { bg, flow, ring, title, sub, now, total, fill, play };
  }

  private renderFlow(): void {
    const flow = this.els.flow;
    const track = readTrack();
    const { items, current } = readQueue();
    type Slot = { art: string | null; title: string; d: number; el?: HTMLElement };
    const slots: Slot[] = [];
    if (current >= 0 && this.covers !== 'flat') {
      for (let d = -2; d <= 2; d++) {
        const it = items[current + d];
        if (it) slots.push({ art: d === 0 && track?.art ? track.art : it.art, title: it.title, d, el: it.el });
      }
    }
    if (!slots.some((s) => s.d === 0)) slots.push({ art: track?.art ?? null, title: track?.title ?? '', d: 0 });

    flow.replaceChildren(
      ...slots.map((s) => {
        const isCur = s.d === 0;
        const img = h('img', { alt: '', draggable: 'false', decoding: 'async' });
        if (s.art) img.src = artAtSize(s.art, isCur ? 1200 : 400);
        const sleeve = h('span', { class: 'frost-sleeve' }, img);
        const item = h(
          'button',
          {
            type: 'button',
            class: `frost-cover${isCur ? ' is-current' : ''}`,
            'aria-label': isCur ? 'Play or pause' : `Play ${s.title}`,
            tabindex: isCur ? 0 : -1,
          },
          isCur && this.covers === 'vinyl' ? this.disc(s.art) : null,
          sleeve,
        );
        const side = Math.sign(s.d);
        const dist = Math.abs(s.d);
        item.style.transform = isCur
          ? 'translateZ(40px)'
          : `translateX(${side * (58 + (dist - 1) * 34)}%) translateZ(${-140 * dist}px) rotateY(${-side * 50}deg)`;
        item.style.zIndex = String(10 - dist);
        item.style.setProperty('--frost-dim', String(dist * 0.28));
        item.addEventListener('click', () => {
          if (isCur) press('play');
          else if (s.el) (s.el.querySelector<HTMLElement>('ytmusic-play-button-renderer') ?? s.el).click();
        });
        return item;
      }),
    );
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

  private progress(): void {
    if (!this.root || !this.isOpen) return;
    const m = media();
    const t = m?.currentTime ?? 0;
    const d = m && Number.isFinite(m.duration) ? m.duration : 0;
    this.els.now.textContent = formatTime(t);
    this.els.total.textContent = formatTime(d);
    this.els.fill.style.transform = `scaleX(${d ? Math.min(1, t / d) : 0})`;
  }

  private playState(): void {
    if (!this.root) return;
    const playing = !!media() && !media()!.paused;
    this.root.classList.toggle('is-playing', playing);
    const b = this.els.play;
    b.replaceChildren(icon(playing ? ICONS.pause : ICONS.play));
    b.setAttribute('aria-label', playing ? 'Pause' : 'Play');
    b.title = playing ? 'Pause' : 'Play';
  }

  private drawRing(data: Uint8Array | null, level: number): void {
    if (!this.root || !this.isOpen) return;
    const cv = this.els.ring;
    const g = cv.getContext('2d');
    const cur = this.els.flow.querySelector<HTMLElement>('.frost-cover.is-current');
    if (!g || !cur) return;
    const size = cur.offsetWidth * 1.34;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (cv.width !== Math.round(size * dpr)) {
      cv.width = cv.height = Math.round(size * dpr);
      cv.style.width = cv.style.height = `${size}px`;
    }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, size, size);
    const accent = getComputedStyle(document.documentElement).getPropertyValue('--frost-accent').trim() || '#9db4ff';
    const c = size / 2;
    const inner = cur.offsetWidth * 0.5 * 1.08;
    const spokes = 120;
    this.ringPhase += 0.002 + level * 0.01;
    g.strokeStyle = accent;
    g.lineCap = 'round';
    for (let i = 0; i < spokes; i++) {
      const a = (i / spokes) * Math.PI * 2 + this.ringPhase - Math.PI / 2;
      // Mirror the spectrum so the ring is symmetric left/right.
      const k = i < spokes / 2 ? i : spokes - i;
      const v = data ? data[Math.floor((k / (spokes / 2)) * data.length * 0.55)] / 255 : 0.04;
      const len = 3 + Math.pow(v, 1.5) * size * 0.11;
      g.globalAlpha = 0.25 + v * 0.65;
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(c + Math.cos(a) * inner, c + Math.sin(a) * inner);
      g.lineTo(c + Math.cos(a) * (inner + len), c + Math.sin(a) * (inner + len));
      g.stroke();
    }
    g.globalAlpha = 1;
  }

  private onKey(e: KeyboardEvent): void {
    if (isTypingTarget(e.target)) return;
    if (e.altKey && e.shiftKey && e.code === 'KeyL') {
      e.preventDefault();
      e.stopPropagation();
      this.toggle();
      return;
    }
    if (!this.isOpen) return;
    const keys: Record<string, () => void> = {
      Escape: () => this.close(),
      Space: () => press('play'),
      ArrowLeft: () => press('prev'),
      ArrowRight: () => press('next'),
    };
    const fn = keys[e.code];
    if (fn && !e.metaKey && !e.ctrlKey && !e.altKey) {
      // Keep YouTube Music's own shortcuts from also firing under the room.
      e.preventDefault();
      e.stopPropagation();
      fn();
    }
  }
}
