import { h } from '../../content/dom.ts';
import { fromHex, type RGB } from '../../shared/color.ts';
import { clockDigits } from '../../shared/time-words.ts';
import type { Pane } from '../pane.ts';

/** One way of showing the time. */
export interface Face {
  el: HTMLElement;
  /** Once a second. */
  tick(now: Date): void;
  /** Every frame, for a face that never stands still. With movement turned off it's once a second, and `dt` is 0. */
  frame?(now: Date, dt: number): void;
  /** The cover has changed. */
  wear?(cover: string | null): void;
}

export interface Wanted {
  twelve: boolean;
  /** The last song's cover, for the record. */
  cover: string | null;
  pane: Pane | null;
}

const SVG = 'http://www.w3.org/2000/svg';
export function svg(tag: string, attrs: Record<string, string | number>, ...children: Element[]): SVGElement {
  const el = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  el.append(...children);
  return el;
}

/** Plain digits, for the faces that tell the time by something harder to read. */
export function plainDigits(twelve: boolean): { el: HTMLElement; show(now: Date): void } {
  const digits = h('span', { class: 'big-digits' });
  const half = h('span', { class: 'half' });
  return {
    el: h('div', { class: 'beside' }, digits, half),
    show(now) {
      const d = clockDigits(now, twelve);
      digits.textContent = `${d.hours}:${d.minutes}`;
      half.textContent = d.half;
    },
  };
}

/** A canvas that keeps to the size it's given, measured in CSS pixels. */
export function drawing(cls: string): { canvas: HTMLCanvasElement; g: CanvasRenderingContext2D; fit(): { w: number; h: number; changed: boolean } } {
  const canvas = h('canvas', { class: cls, 'aria-hidden': 'true' });
  const g = canvas.getContext('2d');
  if (!g) throw new Error('No 2D context');
  let was = '';
  return {
    canvas,
    g,
    fit() {
      const [w, high] = [canvas.clientWidth, canvas.clientHeight];
      const s = Math.min(devicePixelRatio, 2);
      const key = `${w} ${high} ${s}`;
      const changed = key !== was;
      if (changed) {
        was = key;
        canvas.width = Math.max(1, Math.round(w * s));
        canvas.height = Math.max(1, Math.round(high * s));
        g.setTransform(s, 0, 0, s, 0, 0);
      }
      return { w, h: high, changed };
    },
  };
}

/** The theme's accent, and whether the page is light, for what's drawn rather than styled. */
export function wearing(): { accent: RGB; light: boolean } {
  const root = document.documentElement;
  return { accent: fromHex(getComputedStyle(root).getPropertyValue('--verglas-accent').trim()), light: root.classList.contains('is-light') };
}
