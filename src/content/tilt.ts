/**
 * 3D cover tilt: the hovered cover leans toward the pointer and catches a highlight.
 * One delegated pointer listener, one transform write per frame, nothing else.
 */
const TARGETS = 'ytmusic-two-row-item-renderer .image-wrapper, ytmusic-player-page ytmusic-player#player';

export class Tilt {
  private on = false;
  private current: HTMLElement | null = null;
  private frame = 0;
  private last: PointerEvent | null = null;
  private reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  constructor() {
    document.addEventListener('pointermove', (e) => this.move(e), { passive: true });
    document.addEventListener('pointerleave', () => this.release(), { passive: true });
  }

  setEnabled(on: boolean): void {
    this.on = on;
    if (!on) this.release();
  }

  private move(e: PointerEvent): void {
    if (!this.on || this.reduce.matches || e.pointerType === 'touch') return;
    this.last = e;
    if (!this.frame) this.frame = requestAnimationFrame(() => this.apply());
  }

  private apply(): void {
    this.frame = 0;
    const e = this.last;
    if (!e) return;
    const target = e.target instanceof Element ? e.target.closest<HTMLElement>(TARGETS) : null;
    if (target !== this.current) this.release();
    if (!target) return;
    // The video itself shouldn't wobble while it plays.
    if (target.id === 'player' && document.querySelector('ytmusic-player-page[player-page-ui-state*="VIDEO"]')) return;
    this.current = target;
    const r = target.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    const max = target.id === 'player' ? 5 : 12;
    const lift = target.id === 'player' ? 1.01 : 1.04;
    target.classList.remove('verglas-untilt');
    target.classList.add('verglas-tilt');
    target.style.transform = `perspective(800px) rotateX(${((0.5 - py) * max).toFixed(2)}deg) rotateY(${((px - 0.5) * max).toFixed(2)}deg) scale(${lift})`;
    target.style.setProperty('--verglas-gx', `${(px * 100).toFixed(1)}%`);
    target.style.setProperty('--verglas-gy', `${(py * 100).toFixed(1)}%`);
  }

  private release(): void {
    const el = this.current;
    this.current = null;
    if (!el) return;
    el.classList.remove('verglas-tilt');
    el.classList.add('verglas-untilt');
    el.style.removeProperty('transform');
    el.style.removeProperty('--verglas-gx');
    el.style.removeProperty('--verglas-gy');
    window.setTimeout(() => el.classList.remove('verglas-untilt'), 560);
  }
}
