import { h } from '../../content/dom.ts';
import { dayKey, lastDays } from '../../shared/day.ts';
import { parseDays, TIME_KEY, TIME_ON_KEY, topSites, totalOf } from '../../shared/screen-time.ts';
import { button, formatLong, gate, letter, onStored, warn, week, weekday } from '../kit.ts';

/** Time on each site today, and the week behind it. */
export function screenTime(body: HTMLElement): void {
  async function load(): Promise<void> {
    const got = await chrome.storage.local.get([TIME_KEY, TIME_ON_KEY]);
    const allowed = await chrome.permissions.contains({ permissions: ['tabs'] });
    if (got[TIME_ON_KEY] !== true || !allowed) {
      return gate(
        body,
        'See where your browser time goes. Verglas counts minutes per site, never pages, and keeps them on this computer.',
        'Start counting',
        () => chrome.permissions.request({ permissions: ['tabs'] }),
        () => void chrome.storage.local.set({ [TIME_ON_KEY]: true }).then(load).catch(warn('start counting')),
      );
    }
    const now = Date.now();
    const days = parseDays(got[TIME_KEY], now);
    const sites = days[dayKey(now)];
    const top = topSites(sites, 12);
    body.replaceChildren(
      h('div', { class: 'split' }, h('div', {}, h('strong', { class: 'figure' }, formatLong(totalOf(sites))), h('span', { class: 'sub' }, 'today')), week(lastDays(7, now).map((d) => ({ day: weekday(d, 'narrow'), value: totalOf(days[d]), label: `${weekday(d, 'long')}: ${formatLong(totalOf(days[d]))}` })))),
      h(
        'ol',
        { class: 'rows' },
        ...top.map(([site, s]) => {
          const li = h('li', { class: 'has-bar' }, letter(site), h('span', { class: 'grow' }, site), h('span', { class: 'sub' }, formatLong(s)));
          li.style.setProperty('--h', String(s / top[0][1]));
          return li;
        }),
      ),
      ...(top.length ? [] : [h('p', { class: 'hint' }, 'Counting. The first minutes show up shortly.')]),
      h(
        'div',
        { class: 'foot' },
        button('Stop counting', () => void chrome.storage.local.set({ [TIME_ON_KEY]: false }).then(load).catch(warn('stop counting')), 'text-btn'),
        button('Clear', () => {
          if (confirm('Clear all your screen time? This can’t be undone.')) chrome.storage.local.remove(TIME_KEY).then(load).catch(warn('clear screen time'));
        }, 'text-btn'),
      ),
    );
  }
  const reload = () => void load().catch(warn('load screen time'));
  reload();
  onStored([TIME_KEY, TIME_ON_KEY], reload);
}
