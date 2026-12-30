import { arrowKeys, h } from '../../content/dom.ts';
import { dayKey } from '../../shared/day.ts';
import { BREAK_MINUTES, FOCUS_ALARM, FOCUS_KEY, FOCUS_LOG_KEY, FOCUS_MINUTES, formatClock, parseFocus, type FocusMinutes, type FocusState } from '../../shared/focus.ts';
import { button, onStored, poll, warn } from '../kit.ts';
import { askPlayer, control } from '../player.ts';

/** A stretch of work with music that starts with it and fades out at its end. */
export function focus(body: HTMLElement): void {
  let state: FocusState = { mode: 'off' };
  let minutes: FocusMinutes = 30;
  let done = 0;
  const NS = 'http://www.w3.org/2000/svg';
  const ring = document.createElementNS(NS, 'svg');
  ring.setAttribute('viewBox', '-50 -50 100 100');
  ring.setAttribute('aria-hidden', 'true');
  const [track, arc] = ['track', 'arc'].map((c) => {
    const el = document.createElementNS(NS, 'circle');
    el.setAttribute('r', '45');
    el.setAttribute('class', c);
    el.setAttribute('pathLength', '1');
    ring.append(el);
    return el;
  });
  void track;
  const left = h('strong', { role: 'timer' });
  const what = h('span');
  const lengths = h(
    'div',
    { class: 'seg', role: 'radiogroup', 'aria-label': 'Minutes' },
    ...FOCUS_MINUTES.map((m) => {
      const b = h('button', { type: 'button', role: 'radio', 'data-minutes': m }, String(m));
      b.addEventListener('click', () => {
        minutes = m;
        draw();
      });
      return b;
    }),
  );
  arrowKeys(lengths);
  const go = button('Start', () => void (state.mode === 'off' ? start() : stop()).catch(warn('change the focus timer')), 'btn is-main');
  body.append(h('div', { class: 'focus' }, h('div', { class: 'dial' }, ring, h('div', { class: 'dial-text' }, left, what)), h('div', { class: 'stack' }, lengths, go)));

  async function start(): Promise<void> {
    const endsAt = Date.now() + minutes * 60_000;
    await chrome.storage.local.set({ [FOCUS_KEY]: { mode: 'focus', endsAt, minutes } satisfies FocusState });
    await chrome.alarms.create(FOCUS_ALARM, { when: endsAt });
    const p = await askPlayer();
    if (p.is !== 'on' || !p.state.title) return;
    if (!p.state.playing) await control({ do: 'toggle' });
    // The sleep timer runs for the same time, and it's what fades the music out.
    await control({ do: 'sleep', choice: minutes });
  }
  async function stop(): Promise<void> {
    const working = state.mode === 'focus';
    await chrome.storage.local.set({ [FOCUS_KEY]: { mode: 'off' } satisfies FocusState });
    await chrome.alarms.clear(FOCUS_ALARM);
    if (working && (await askPlayer()).is === 'on') await control({ do: 'sleep', choice: 'off' });
  }

  function draw(): void {
    const off = state.mode === 'off';
    const whole = state.mode === 'focus' ? state.minutes : state.mode === 'break' ? BREAK_MINUTES : minutes;
    const ms = state.mode === 'off' ? whole * 60_000 : Math.max(0, state.endsAt - Date.now());
    left.textContent = formatClock(ms);
    what.textContent = state.mode === 'focus' ? 'to go' : state.mode === 'break' ? 'of break' : done ? `${done} min today` : 'minutes';
    arc.style.strokeDashoffset = String(1 - ms / (whole * 60_000));
    body.dataset.mode = state.mode;
    lengths.hidden = !off;
    go.textContent = off ? 'Start' : state.mode === 'break' ? 'Skip the break' : 'Stop';
    for (const b of lengths.querySelectorAll('button')) {
      const on = Number(b.dataset.minutes) === minutes;
      b.setAttribute('aria-checked', String(on));
      b.tabIndex = on ? 0 : -1;
    }
  }
  async function load(): Promise<void> {
    const got = await chrome.storage.local.get([FOCUS_KEY, FOCUS_LOG_KEY]);
    state = parseFocus(got[FOCUS_KEY]);
    // The browser was closed when this one ran out, so nothing ended it.
    if (state.mode !== 'off' && state.endsAt < Date.now() - 60_000) state = { mode: 'off' };
    done = ((got[FOCUS_LOG_KEY] ?? {}) as Record<string, number>)[dayKey(Date.now())] ?? 0;
    draw();
  }
  load().catch(warn('load the focus timer'));
  onStored([FOCUS_KEY, FOCUS_LOG_KEY], () => void load().catch(warn('load the focus timer')));
  poll(body, 1000, draw);
}
