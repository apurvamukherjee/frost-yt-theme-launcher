import { loadSettings, SETTINGS_KEY } from '../shared/settings.ts';
import { credit, parseDays, siteOf, TIME_KEY, TIME_ON_KEY, type Watch } from '../shared/screen-time.ts';

/**
 * Counts the time each site spends in front of you. Off until it's turned on from the home page, which is also
 * when Chrome asks for the right to see which site a tab is on.
 */
const ALARM = 'verglas:look';
/** Where the last look is kept: the worker is stopped between looks. */
const WATCH_KEY = 'verglas:watch';
const IDLE_SECONDS = 60;

async function inFront(): Promise<string | null> {
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  if (!tab?.url || tab.incognito) return null;
  if (!(await chrome.windows.get(tab.windowId)).focused) return null;
  const state = await chrome.idle.queryState(IDLE_SECONDS);
  // Hands off the keyboard while something plays is watching, not leaving.
  return state === 'active' || (state === 'idle' && tab.audible) ? siteOf(tab.url) : null;
}

async function look(): Promise<void> {
  const on = (await chrome.storage.local.get(TIME_ON_KEY))[TIME_ON_KEY] === true && (await loadSettings()).enabled && (await chrome.permissions.contains({ permissions: ['tabs'] }));
  if (!on) {
    await Promise.all([chrome.alarms.clear(ALARM), chrome.storage.session.remove(WATCH_KEY)]);
    return;
  }
  const now = Date.now();
  const last = (await chrome.storage.session.get(WATCH_KEY))[WATCH_KEY] as Watch | undefined;
  if (last?.site) {
    const days = parseDays((await chrome.storage.local.get(TIME_KEY))[TIME_KEY], now);
    await chrome.storage.local.set({ [TIME_KEY]: credit(days, last, now) });
  }
  const watch: Watch = { site: await inFront(), since: now };
  await chrome.storage.session.set({ [WATCH_KEY]: watch });
  if (!(await chrome.alarms.get(ALARM))) await chrome.alarms.create(ALARM, { periodInMinutes: 1 });
}

/** One look after another, so two events at once can't count the same minute twice. */
let looks: Promise<void> = Promise.resolve();
const lookSoon = () => {
  looks = looks.then(look).catch((err: unknown) => console.warn('Verglas: could not count screen time', err));
};

export function watchScreenTime(): void {
  chrome.tabs.onActivated.addListener(lookSoon);
  chrome.tabs.onUpdated.addListener((_id, change, tab) => {
    if (change.url && tab.active) lookSoon();
  });
  chrome.windows.onFocusChanged.addListener(lookSoon);
  chrome.idle.setDetectionInterval(IDLE_SECONDS);
  chrome.idle.onStateChanged.addListener(lookSoon);
  chrome.alarms.onAlarm.addListener((a) => {
    if (a.name === ALARM) lookSoon();
  });
  chrome.storage.onChanged.addListener((changes, area) => {
    if ((area === 'local' && changes[TIME_ON_KEY]) || (area === 'sync' && changes[SETTINGS_KEY])) lookSoon();
  });
}
