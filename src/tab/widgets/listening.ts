import { h } from '../../content/dom.ts';
import { dayKey } from '../../shared/day.ts';
import { overTime, parsePlays, PLAYS_KEY, summarize } from '../../shared/replay.ts';
import { onStored, warn, week, weekday } from '../kit.ts';

/** Today's music from Replay, and the week behind it. */
export function listening(body: HTMLElement): void {
  async function load(): Promise<void> {
    const now = Date.now();
    const plays = parsePlays((await chrome.storage.local.get(PLAYS_KEY))[PLAYS_KEY]);
    const days = overTime(plays, 7, now);
    const { streak, topArtists } = summarize(plays, 7, now, 1);
    body.replaceChildren(
      h(
        'div',
        { class: 'split' },
        h('div', {}, h('strong', { class: 'figure' }, `${days.at(-1)?.minutes ?? 0} min`), h('span', { class: 'sub' }, 'of music today')),
        week(days.map((d) => ({ day: weekday(dayKey(d.from), 'narrow'), value: d.minutes, label: `${weekday(dayKey(d.from), 'long')}: ${d.minutes} min` }))),
      ),
      h('p', { class: 'hint' }, topArtists.length ? `Mostly ${topArtists[0].artist} this week. ${streak > 1 ? `${streak} days in a row.` : ''}` : 'Play some music and your week fills in.'),
      h('div', { class: 'foot' }, h('a', { class: 'text-btn', href: 'replay.html' }, 'Open Replay')),
    );
  }
  load().catch(warn('load your listening'));
  onStored([PLAYS_KEY], () => void load().catch(warn('load your listening')));
}
