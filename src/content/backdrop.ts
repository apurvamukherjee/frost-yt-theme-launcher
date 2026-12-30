import { artAtSize } from '../shared/art.ts';
import { h } from './dom.ts';

/** Small, because the picture is about to be blurred beyond recognition anyway. */
const SIZE = 72;
const BLUR = 9;

/**
 * A blurred cover filling its box, as two layers that cross-fade between songs.
 *
 * The blur is drawn once per cover into a tiny canvas that CSS stretches over the window.
 * Blurring with a CSS filter instead makes the graphics card redo a window-sized blur
 * for every frame the backdrop drifts.
 */
export class Backdrop {
  readonly el: HTMLElement;
  private readonly layers = [this.layer(), this.layer()];
  private shown = 0;
  private art: string | null = null;

  constructor(attrs: { id?: string; class?: string }) {
    this.el = h('div', { ...attrs, 'aria-hidden': 'true' }, ...this.layers);
  }

  private layer(): HTMLCanvasElement {
    return h('canvas', { class: 'verglas-bd-layer', width: SIZE, height: SIZE });
  }

  set(art: string | null): void {
    if (art === this.art) return;
    this.art = art;
    const next = this.layers[1 - this.shown];
    const prev = this.layers[this.shown];
    if (!art) {
      prev.classList.remove('is-shown');
      return;
    }
    const img = new Image();
    img.onload = () => {
      if (this.art !== art) return;
      const g = next.getContext('2d');
      if (!g) return;
      g.clearRect(0, 0, SIZE, SIZE);
      g.filter = `blur(${BLUR}px) saturate(1.5)`;
      // Drawn past the edges, or the blur would fade out to nothing there. The cover comes from another
      // site, so this canvas can be shown but never read back.
      const over = BLUR * 2;
      g.drawImage(img, -over, -over, SIZE + over * 2, SIZE + over * 2);
      next.classList.add('is-shown');
      prev.classList.remove('is-shown');
      this.shown = 1 - this.shown;
    };
    img.onerror = () => {
      if (this.art === art) prev.classList.remove('is-shown');
    };
    img.src = artAtSize(art, 226);
  }
}
