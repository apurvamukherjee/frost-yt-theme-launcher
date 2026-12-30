import { dayKey } from '../shared/day.ts';
import { after, BREAK_MINUTES, FOCUS_ALARM, FOCUS_KEY, FOCUS_LOG_KEY, parseFocus } from '../shared/focus.ts';

/** Ends a stretch of focus or a break on time, with no home page open. */
async function ring(): Promise<void> {
  const state = parseFocus((await chrome.storage.local.get(FOCUS_KEY))[FOCUS_KEY]);
  const now = Date.now();
  // Stopped, or started again, since this alarm was set.
  if (state.mode === 'off' || state.endsAt > now + 1000) return;
  const next = after(state, now);
  if (state.mode === 'focus') {
    const log = ((await chrome.storage.local.get(FOCUS_LOG_KEY))[FOCUS_LOG_KEY] ?? {}) as Record<string, number>;
    const day = dayKey(now);
    await chrome.storage.local.set({ [FOCUS_LOG_KEY]: { ...log, [day]: (log[day] ?? 0) + state.minutes } });
  }
  await chrome.storage.local.set({ [FOCUS_KEY]: next });
  if (next.mode === 'break') await chrome.alarms.create(FOCUS_ALARM, { when: next.endsAt });
  await chrome.notifications.create('verglas-focus', {
    type: 'basic',
    iconUrl: chrome.runtime.getURL('icons/icon-128.png'),
    title: state.mode === 'focus' ? `${state.minutes} minutes done` : 'Break’s over',
    message: state.mode === 'focus' ? `Take ${BREAK_MINUTES}. Look at something far away.` : 'Open a new tab to start again.',
  });
}

export function watchFocus(): void {
  chrome.alarms.onAlarm.addListener((a) => {
    if (a.name === FOCUS_ALARM) ring().catch((err: unknown) => console.warn('Verglas: could not end the focus timer', err));
  });
}
