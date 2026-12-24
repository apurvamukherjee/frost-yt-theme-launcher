import { h } from '../content/dom.ts';

export interface Column {
  /** Under the axis; empty where a label would crowd its neighbours. */
  tick: string;
  /** The whole name of the column, for the tooltip and the table. */
  name: string;
  minutes: number;
}

const minutes = (n: number) => `${n.toLocaleString()} min`;

/** A round number at or just above `n`, so the axis reads 60 and 120 rather than 57 and 113. */
export function niceTop(n: number): number {
  if (n <= 10) return 10;
  const size = 10 ** Math.floor(Math.log10(n));
  return ([1, 1.5, 2, 3, 4, 5, 6, 8, 10].find((s) => s * size >= n) ?? 10) * size;
}

/**
 * Columns of minutes in the accent colour, with a tooltip on each. The same numbers sit in a table
 * that only screen readers see, since a tooltip is out of their reach.
 */
export function columns(host: HTMLElement, data: readonly Column[], caption: string): void {
  const top = niceTop(Math.max(...data.map((d) => d.minutes)));
  const tip = h('div', { class: 'tip', hidden: true }, h('strong'), h('span'));
  const [value, name] = tip.children;
  const most = data.reduce((m, d, i) => (d.minutes > data[m].minutes ? i : m), 0);

  const bars = data.map((d, i) => {
    const bar = h('div', { class: 'col' }, h('i', { class: d.minutes ? '' : 'is-zero' }));
    bar.style.setProperty('--h', String(d.minutes / top));
    // Only the tallest carries its number; the axis and tooltips have the rest.
    if (i === most && d.minutes) bar.append(h('b', {}, d.minutes.toLocaleString()));
    const show = () => {
      value.textContent = minutes(d.minutes);
      name.textContent = d.name;
      tip.hidden = false;
      const [box, at] = [plot.getBoundingClientRect(), bar.getBoundingClientRect()];
      const half = tip.offsetWidth / 2;
      tip.style.left = `${Math.min(box.width - half, Math.max(half, at.left - box.left + at.width / 2))}px`;
      tip.style.bottom = `${(d.minutes / top) * 100}%`;
    };
    bar.addEventListener('pointerenter', show);
    bar.addEventListener('pointerleave', () => (tip.hidden = true));
    return bar;
  });
  const plot = h(
    'div',
    { class: 'plot', 'aria-hidden': 'true' },
    h('span', { class: 'grid', style: 'bottom:100%' }, h('em', {}, top.toLocaleString())),
    h('span', { class: 'grid', style: 'bottom:50%' }, h('em', {}, (top / 2).toLocaleString())),
    h('div', { class: 'cols' }, ...bars),
    tip,
  );
  const ticks = h('div', { class: 'ticks', 'aria-hidden': 'true' }, ...data.map((d) => h('span', {}, d.tick)));
  const table = h(
    'table',
    { class: 'sr' },
    h('caption', {}, caption),
    ...data.filter((d) => d.minutes).map((d) => h('tr', {}, h('th', { scope: 'row' }, d.name), h('td', {}, minutes(d.minutes)))),
  );
  host.replaceChildren(plot, ticks, table);
}
