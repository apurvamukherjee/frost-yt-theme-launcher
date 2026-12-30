import { h, icon } from './dom.ts';

interface HudOptions {
  icon?: string;
  /** 0-1: draws a meter under the words, for things like volume. */
  level?: number;
  /** A button beside the words; the message then waits for you instead of fading. */
  action?: { label: string; run: () => void };
}

const SHOW_MS = 1600;

/** A small glass message near the top of the window that says what a key press just did. */
export class Hud {
  private readonly el = h('div', { id: 'verglas-hud', role: 'status', 'data-verglas-over': true, hidden: true });
  private timer = 0;
  private waiting = false;

  show(text: string, o: HudOptions = {}): void {
    // A question that's still open outranks passing news.
    if (this.waiting && !o.action) return;
    this.waiting = !!o.action;
    if (!this.el.isConnected) document.body.append(this.el);
    const meter = h('span', { class: 'verglas-hud-meter', 'aria-hidden': 'true' }, h('i'));
    if (o.level !== undefined) meter.style.setProperty('--level', String(Math.min(1, Math.max(0, o.level))));
    const button = o.action && h('button', { type: 'button' }, o.action.label);
    button?.addEventListener('click', () => {
      this.hide();
      o.action?.run();
    });
    this.el.replaceChildren(...(o.icon ? [icon(o.icon)] : []), h('span', { class: 'verglas-hud-text' }, text), ...(o.level === undefined ? [] : [meter]), ...(button ? [button] : []));
    this.el.hidden = false;
    window.clearTimeout(this.timer);
    if (!o.action) this.timer = window.setTimeout(() => this.hide(), SHOW_MS);
  }

  private hide(): void {
    this.waiting = false;
    this.el.hidden = true;
  }
}
