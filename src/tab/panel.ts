import { arrowKeys, cssUrl, h, ICONS } from '../content/dom.ts';
import { FACES, GLASSES, MAX_ZONES, PHOTO_KEY, SOURCES, WIDGETS, type Home, type Scene } from '../shared/home.ts';
import { LOOKS } from '../shared/visuals.ts';
import { button, iconButton, warn } from './kit.ts';
import { savePhoto } from './picture.ts';

const SCENES: readonly { id: Scene; name: string }[] = [{ id: 'still', name: 'Still' }, ...LOOKS.map(({ id, name }) => ({ id, name }))];

/** Most looks melt a picture down to its colours. Someone who picks a photo or a wall of covers wants to see it, and can pick a look after. */
const AS_IT_IS: Partial<Home> = { scene: 'still' };

/** Everything about the page that can be changed, in one list down the side. */
export class Panel {
  private home: Home | null = null;

  constructor(
    private readonly el: HTMLElement,
    private readonly change: (patch: Partial<Home>) => void,
    private readonly close: () => void,
  ) {}

  /** Built once; after that only what's chosen changes, so nothing loses focus under the pointer or the keyboard. */
  show(home: Home): void {
    const first = !this.home;
    this.home = home;
    if (first) this.build();
    for (const group of this.el.querySelectorAll<HTMLElement>('[data-choice]')) {
      const now = String(home[group.dataset.choice as keyof Home]);
      for (const b of group.querySelectorAll<HTMLButtonElement>('[role="radio"]')) {
        const on = b.dataset.value === now;
        b.setAttribute('aria-checked', String(on));
        b.tabIndex = on ? 0 : -1;
      }
    }
    for (const box of this.el.querySelectorAll<HTMLInputElement>('[data-widget]')) box.checked = !home.hidden.some((id) => id === box.dataset.widget);
    this.el.querySelector<HTMLInputElement>('#ice')!.value = String(home.ice);
    this.el.querySelector('#face-blurb')!.textContent = FACES.find((f) => f.id === home.face)!.blurb;
    this.el.querySelector('#glass-blurb')!.textContent = GLASSES.find((g) => g.id === home.glass)!.blurb;
    this.zones(home);
  }

  private choice(key: 'face' | 'source' | 'scene' | 'glass' | 'hours', label: string, options: readonly { id: string; name: string }[], cls: string): HTMLElement {
    const group = h(
      'div',
      { class: cls, role: 'radiogroup', 'aria-label': label, 'data-choice': key },
      ...options.map((o) => {
        const b = h('button', { type: 'button', role: 'radio', 'data-value': o.id }, h('span', {}, o.name));
        if (key === 'scene' && o.id !== 'still') b.style.backgroundImage = cssUrl(`looks/${o.id}.jpg`);
        if (key === 'glass') b.style.backgroundImage = cssUrl(`glass/${o.id}.jpg`);
        b.addEventListener('click', () => {
          // The options come from the lists the types are made of.
          this.change({ [key]: o.id, ...(o.id === 'photo' || o.id === 'albums' ? AS_IT_IS : {}) } as Partial<Home>);
          if (o.id === 'photo') void chrome.storage.local.get(PHOTO_KEY).then((got) => !got[PHOTO_KEY] && this.el.querySelector<HTMLInputElement>('#photo')!.click());
        });
        return b;
      }),
    );
    arrowKeys(group);
    return group;
  }

  private build(): void {
    const ice = h('input', { id: 'ice', type: 'range', min: 0, max: 100, 'aria-label': 'How much glass' });
    ice.addEventListener('input', () => this.change({ ice: Number(ice.value) }));
    const note = h('p', { class: 'hint', role: 'status' });
    const photo = h('input', { id: 'photo', type: 'file', accept: 'image/*', hidden: true });
    photo.addEventListener('change', () => {
      const file = photo.files?.[0];
      // Cleared, so choosing the same file again still counts as a change.
      photo.value = '';
      if (!file) return;
      savePhoto(file).then(
        () => {
          note.textContent = '';
          this.change({ source: 'photo', ...AS_IT_IS });
        },
        (err: unknown) => {
          warn('use that photo')(err);
          note.textContent = 'Couldn’t read that picture. Try a JPEG or PNG.';
        },
      );
    });
    const zone = h('select', { 'aria-label': 'Add a time zone' }, h('option', { value: '' }, 'Add a city…'), ...Intl.supportedValuesOf('timeZone').map((z) => h('option', { value: z }, z.replace(/_/g, ' '))));
    zone.addEventListener('change', () => {
      const zones = this.home?.zones ?? [];
      if (zone.value && !zones.includes(zone.value)) this.change({ zones: [...zones, zone.value] });
      zone.value = '';
    });
    const off = button('Use the browser’s own new tab', () => this.change({ on: false }), 'text-btn');
    this.el.replaceChildren(
      h('header', {}, h('h2', {}, 'Customise'), iconButton('Close', ICONS.close, this.close)),
      h('h3', {}, 'Clock'),
      this.choice('face', 'Clock', FACES, 'chips'),
      h('p', { id: 'face-blurb', class: 'hint' }),
      this.choice('hours', 'Hours', [{ id: 'auto', name: 'Automatic' }, { id: '12', name: '12-hour' }, { id: '24', name: '24-hour' }], 'seg'),
      h('ul', { class: 'zones' }),
      zone,
      h('h3', {}, 'Wallpaper'),
      this.choice('source', 'Wallpaper', SOURCES, 'seg'),
      button('Choose a photo', () => photo.click(), 'text-btn'),
      photo,
      note,
      this.choice('scene', 'Movement', SCENES, 'scenes'),
      h('h3', {}, 'Glass'),
      this.choice('glass', 'Glass', GLASSES, 'scenes'),
      h('p', { id: 'glass-blurb', class: 'hint' }),
      h('label', { class: 'slider' }, h('span', {}, 'Amount'), ice),
      h('h3', {}, 'Widgets'),
      h('p', { class: 'hint' }, 'Drag a widget to move it, or use the buttons on it.'),
      h(
        'ul',
        { class: 'toggles' },
        ...WIDGETS.map((w) => {
          const box = h('input', { type: 'checkbox', role: 'switch', 'data-widget': w.id });
          box.addEventListener('change', () => {
            const hidden = (this.home?.hidden ?? []).filter((id) => id !== w.id);
            this.change({ hidden: box.checked ? hidden : [...hidden, w.id] });
          });
          return h('li', {}, h('label', {}, h('span', {}, w.name), box));
        }),
      ),
      h('h3', {}, 'New tabs'),
      h('p', { class: 'hint' }, 'You can bring this page back from the Verglas button in the toolbar.'),
      off,
      h('p', { class: 'hint' }, 'Is there a bar along the bottom with Verglas’s name on it? Chrome adds that. Right-click it and choose “Hide footer on New Tab page”.'),
    );
  }

  private zones(home: Home): void {
    this.el.querySelector('.zones')!.replaceChildren(
      ...home.zones.map((z) => h('li', {}, h('span', {}, z.replace(/_/g, ' ')), iconButton(`Remove ${z}`, ICONS.close, () => this.change({ zones: home.zones.filter((o) => o !== z) }), 'icon-btn is-small'))),
    );
    this.el.querySelector('select')!.hidden = home.zones.length >= MAX_ZONES;
  }
}
