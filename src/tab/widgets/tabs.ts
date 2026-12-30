import { h, icon, ICONS } from '../../content/dom.ts';
import { bySite, duplicates, hasRoom, isLoose, parseSets, setName, SETS_KEY, toSet, type OpenTab, type TabSet } from '../../shared/tab-tray.ts';
import { button, gate, iconButton, letter, onStored, warn } from '../kit.ts';

const RIGHTS = { permissions: ['tabs', 'tabGroups'] as ('tabs' | 'tabGroups')[] };

/** Every open tab, by site, to close, group, put to sleep or put away in batches. */
export function openTabs(body: HTMLElement): void {
  const picked = new Set<string>();
  /** The last thing closed, to bring back. */
  let closed: TabSet | null = null;
  let said = '';
  let sets: TabSet[] = [];

  async function readSets(): Promise<TabSet[]> {
    return parseSets((await chrome.storage.local.get(SETS_KEY))[SETS_KEY]);
  }
  const openAll = async (set: TabSet) => {
    for (const t of set.tabs) await chrome.tabs.create({ url: t.url, active: false });
  };
  const count = (n: number) => `${n} ${n === 1 ? 'tab' : 'tabs'}`;

  async function close(tabs: OpenTab[]): Promise<void> {
    closed = toSet(tabs, crypto.randomUUID(), Date.now());
    await chrome.tabs.remove(tabs.map((t) => t.id!));
    said = `Closed ${count(tabs.length)}.`;
  }
  async function group(tabs: OpenTab[], sites: string[]): Promise<void> {
    const { id: windowId } = await chrome.windows.getCurrent();
    const ids = tabs.filter((t) => !t.pinned && t.windowId === windowId).map((t) => t.id!);
    if (!ids.length) return void (said = 'Those tabs are pinned or in another window.');
    const groupId = await chrome.tabs.group({ tabIds: ids as [number, ...number[]], createProperties: { windowId } });
    await chrome.tabGroups.update(groupId, { title: sites.length === 1 ? sites[0] : `${sites.length} sites`, collapsed: true });
    said = `Grouped ${count(ids.length)}.`;
  }
  async function sleep(tabs: OpenTab[]): Promise<void> {
    const awake = tabs.filter((t) => !t.discarded);
    await Promise.all(awake.map((t) => chrome.tabs.discard(t.id!)));
    said = `Put ${count(awake.length)} to sleep. They reload when you go back to them.`;
  }
  async function putAway(tabs: OpenTab[]): Promise<void> {
    const now = await readSets();
    if (!hasRoom(now)) return void (said = 'There’s no room for another set. Open or delete one first.');
    // Kept before anything is closed, so a set that can't be saved costs nothing.
    await chrome.storage.local.set({ [SETS_KEY]: [toSet(tabs, crypto.randomUUID(), Date.now()), ...now] });
    await chrome.tabs.remove(tabs.map((t) => t.id!));
    said = `Put away ${count(tabs.length)}.`;
  }

  async function load(): Promise<void> {
    if (!(await chrome.permissions.contains(RIGHTS))) {
      return gate(body, 'Sort out open tabs in batches: close, group or put them to sleep by site, or put a set away for later.', 'Show my tabs', () => chrome.permissions.request(RIGHTS), reload);
    }
    const [tabs, saved] = await Promise.all([chrome.tabs.query({}), readSets()]);
    sets = saved;
    const sites = bySite(tabs);
    for (const s of picked) if (!sites.some((o) => o.site === s)) picked.delete(s);
    const chosen = sites.filter((s) => picked.has(s.site));
    const loose = chosen.flatMap((s) => s.tabs).filter(isLoose);
    const extra = duplicates(tabs);
    const act = (label: string, run: () => Promise<void>, title: string) => {
      const b = button(label, () => {
        closed = null;
        run()
          .then(() => picked.clear())
          .catch((err: unknown) => {
            warn(`${label.toLowerCase()} those tabs`)(err);
            said = 'Some of those tabs couldn’t be changed.';
          })
          .finally(reload);
      }, 'btn is-small');
      b.title = title;
      b.disabled = !loose.length;
      return b;
    };
    const focused = body.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset.site : undefined;
    const scrolled = body.querySelector('.sites')?.scrollTop ?? 0;
    const list = h(
      'ul',
      { class: 'sites' },
      ...sites.map(({ site, tabs: of }) => {
        const b = h('button', { type: 'button', class: 'site', 'aria-pressed': picked.has(site), 'data-site': site, title: of.map((t) => t.title).slice(0, 12).join('\n') }, letter(site), h('span', { class: 'grow' }, site), h('span', { class: 'sub' }, String(of.length)));
        // aria-pressed needs its "false" spelled out, which h() leaves off.
        b.setAttribute('aria-pressed', String(picked.has(site)));
        b.addEventListener('click', () => {
          if (!picked.delete(site)) picked.add(site);
          said = '';
          reload();
        });
        return h('li', {}, b);
      }),
      ...sets.map((set) => {
        const open = h('button', { type: 'button', class: 'site is-set', title: set.tabs.map((t) => t.title).slice(0, 12).join('\n') }, h('span', { class: 'letter is-plain' }, icon(ICONS.queue)), h('span', { class: 'grow' }, setName(set)), h('span', { class: 'sub' }, `${set.tabs.length} put away`));
        open.addEventListener('click', () => {
          openAll(set)
            .then(() => forget(set))
            .catch(warn('open that set'));
        });
        return h('li', {}, open, iconButton(`Delete this set of ${count(set.tabs.length)}`, ICONS.close, () => {
          if (confirm(`Delete this set of ${count(set.tabs.length)}? This can’t be undone.`)) forget(set).catch(warn('delete that set'));
        }, 'icon-btn is-small'));
      }),
    );
    const undo = closed;
    body.replaceChildren(
      h('div', { class: 'tab-bar' }, h('strong', { class: 'figure' }, String(tabs.length)), h('span', { class: 'sub grow' }, chosen.length ? `${count(chosen.flatMap((s) => s.tabs).length)} picked` : 'open. Pick sites to act on.'),
        ...(extra.length ? [button(`Close ${extra.length} ${extra.length === 1 ? 'duplicate' : 'duplicates'}`, () => void close(extra).catch(warn('close the duplicates')).finally(reload), 'btn is-small')] : [])),
      list,
      h(
        'div',
        { class: 'foot' },
        act('Close', () => close(loose), 'Close them. Pinned tabs, tabs playing sound and the ones in front of you stay.'),
        act('Group', () => group(loose, chosen.map((s) => s.site)), 'Put them in one tab group'),
        act('Sleep', () => sleep(loose), 'Free their memory. They reload when you go back.'),
        act('Put away', () => putAway(loose), 'Close them and keep them here as a set'),
        h('span', { class: 'sub grow', role: 'status' }, said),
        undo ? button('Undo', () => {
          closed = null;
          said = '';
          openAll(undo).catch(warn('bring those tabs back')).finally(reload);
        }, 'text-btn') : null,
      ),
    );
    body.querySelector('.sites')!.scrollTop = scrolled;
    if (focused) body.querySelector<HTMLElement>(`[data-site="${CSS.escape(focused)}"]`)?.focus();
  }
  async function forget(set: TabSet): Promise<void> {
    await chrome.storage.local.set({ [SETS_KEY]: (await readSets()).filter((s) => s.id !== set.id) });
  }

  let soon = 0;
  function reload(): void {
    window.clearTimeout(soon);
    // Closing twenty tabs says so twenty times.
    soon = window.setTimeout(() => {
      if (!document.hidden) load().catch(warn('list the open tabs'));
    }, 60);
  }
  load().catch(warn('list the open tabs'));
  chrome.tabs.onRemoved.addListener(reload);
  chrome.tabs.onCreated.addListener(reload);
  chrome.tabs.onUpdated.addListener((_id, change) => {
    if (change.url || change.title || change.pinned !== undefined || change.audible !== undefined) reload();
  });
  document.addEventListener('visibilitychange', reload);
  onStored([SETS_KEY], reload);
}
