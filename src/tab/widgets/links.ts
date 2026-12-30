import { h, ICONS } from '../../content/dom.ts';
import { LINKS_KEY, MAX_LINKS, parseLinks, siteName, toUrl, type Link } from '../../shared/links.ts';
import { iconButton, letter, onStored, warn } from '../kit.ts';

/** The sites you open most, as you choose them. */
export function links(body: HTMLElement): void {
  let all: Link[] = [];
  const grid = h('ul', { class: 'links' });
  const add = h('input', { class: 'line-input', type: 'text', placeholder: 'Add a site, like github.com', 'aria-label': 'Add a site', autocapitalize: 'off', spellcheck: 'false' });
  const note = h('p', { class: 'hint', role: 'status' });
  body.append(grid, add, note);
  const save = (next: Link[]) => {
    all = next;
    draw();
    chrome.storage.sync.set({ [LINKS_KEY]: next }).catch((err: unknown) => {
      warn('save your links')(err);
      note.textContent = 'Couldn’t save that. Try again in a minute.';
    });
  };
  function draw(): void {
    grid.replaceChildren(
      ...all.map((l) => h('li', {}, h('a', { href: l.url, title: l.url }, letter(l.title), h('span', {}, l.title)), iconButton(`Remove ${l.title}`, ICONS.close, () => save(all.filter((o) => o.url !== l.url)), 'icon-btn is-small'))),
    );
  }
  add.addEventListener('input', () => (note.textContent = ''));
  add.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || !add.value.trim()) return;
    const url = toUrl(add.value);
    if (!url) return void (note.textContent = 'That isn’t a web address.');
    if (all.some((l) => l.url === url)) return void (note.textContent = 'It’s already here.');
    if (all.length >= MAX_LINKS) return void (note.textContent = `${MAX_LINKS} is the most that fit. Remove one first.`);
    add.value = '';
    save([...all, { url, title: siteName(url).replace(/\.\w+$/, '') || siteName(url) }]);
  });
  const load = async () => {
    all = parseLinks((await chrome.storage.sync.get(LINKS_KEY))[LINKS_KEY]);
    draw();
  };
  load().catch(warn('load your links'));
  onStored([LINKS_KEY], () => void load().catch(warn('load your links')));
}
