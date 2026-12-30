import { h, icon } from '../content/dom.ts';
import { ART_HOSTS, artAtSize } from '../shared/art.ts';

/** Run now, then every `ms` while `el` is on the page and the page is in view. */
export function poll(el: HTMLElement, ms: number, fn: () => void): void {
  const go = () => {
    if (!document.hidden && el.isConnected) fn();
  };
  fn();
  window.setInterval(go, ms);
  document.addEventListener('visibilitychange', go);
}

/** Call back when any of these stored values change, here or in another tab. */
export function onStored(keys: readonly string[], fn: () => void): void {
  chrome.storage.onChanged.addListener((changes) => {
    if (keys.some((k) => k in changes)) fn();
  });
}

export function button(label: string, run: () => void, cls = 'btn'): HTMLButtonElement {
  const b = h('button', { type: 'button', class: cls }, label);
  b.addEventListener('click', run);
  return b;
}

export function iconButton(label: string, path: string, run: () => void, cls = 'icon-btn'): HTMLButtonElement {
  const b = h('button', { type: 'button', class: cls, title: label, 'aria-label': label }, icon(path));
  b.addEventListener('click', run);
  return b;
}

/** A square with a name's first letter, in a colour of the name's own. Site icons would mean asking each site for one. */
export function letter(name: string): HTMLElement {
  let hue = 0;
  for (const c of name) hue = (hue * 31 + c.codePointAt(0)!) % 360;
  const el = h('span', { class: 'letter', 'aria-hidden': 'true' }, [...name][0]?.toUpperCase() ?? '·');
  el.style.setProperty('--hue', String(hue));
  return el;
}

/** The size every widget shows covers at. One size means one download, whichever of them asks first. */
export const COVER_PX = 320;
/** One clear pixel. Taking the address away instead leaves the browser's broken picture up. */
const BLANK = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
const ASK_AGAIN_MS = [2000, 5000, 15_000, 60_000];

/** Put a cover in `img`. A browser gives up on a picture after one try, so this asks again, sooner if the connection comes back. */
export function showCover(img: HTMLImageElement, art: string | null | undefined): void {
  const url = art && ART_HOSTS.test(art) ? artAtSize(art, COVER_PX) : '';
  if (img.dataset.cover === url) return;
  img.dataset.cover = url;
  if (!url) return img.removeAttribute('src');
  let tries = 0;
  img.onload = () => {
    if (img.src !== BLANK) tries = 0;
  };
  img.onerror = () => {
    if (img.src === BLANK) return;
    img.src = BLANK;
    let waiting = 0;
    const again = () => {
      window.clearTimeout(waiting);
      window.removeEventListener('online', again);
      // It may be showing another song by now, or be gone.
      if (img.dataset.cover === url && img.isConnected) img.src = url;
    };
    waiting = window.setTimeout(again, ASK_AGAIN_MS[Math.min(tries++, ASK_AGAIN_MS.length - 1)]);
    window.addEventListener('online', again);
  };
  img.src = url;
}

/** What a widget says before it may do anything: what it would show, what it needs, and the button that asks. */
export function gate(body: HTMLElement, text: string, label: string, ask: () => Promise<boolean>, open: () => void): void {
  const note = h('p', { class: 'hint' }, text);
  body.replaceChildren(
    note,
    button(label, () => {
      ask()
        .then((ok) => {
          if (ok) open();
          else note.textContent = 'Not allowed, so this stays off. You can try again.';
        })
        .catch((err: unknown) => {
          console.warn('Verglas: could not ask for permission', err);
          note.textContent = 'The browser refused to ask. Try again.';
        });
    }),
  );
}

/** "2 h 14 min", or "under a minute" */
export function formatLong(seconds: number): string {
  const m = Math.floor(seconds / 60);
  if (m < 1) return seconds > 0 ? 'under a minute' : '0 min';
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`;
}

/** Seven small columns, today's the brightest. The numbers are in each one's label. */
export function week(values: readonly { day: string; value: number; label: string }[]): HTMLElement {
  const top = Math.max(1, ...values.map((v) => v.value));
  return h(
    'ol',
    { class: 'week' },
    ...values.map((v) => {
      const bar = h('i');
      bar.style.setProperty('--h', String(v.value / top));
      return h('li', { title: v.label }, bar, h('span', { 'aria-hidden': 'true' }, v.day), h('span', { class: 'sr' }, v.label));
    }),
  );
}

/** "W" for a day like "2026-12-30", in the reader's language. */
export function weekday(day: string, style: 'narrow' | 'long'): string {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { weekday: style });
}

export const warn = (doing: string) => (err: unknown) => console.warn(`Verglas: could not ${doing}`, err);
