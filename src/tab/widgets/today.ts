import { h, ICONS } from '../../content/dom.ts';
import { dayKey } from '../../shared/day.ts';
import { addTask, MAX_TASKS, MAX_TEXT, parseToday, TODAY_KEY, type Today } from '../../shared/today.ts';
import { iconButton, onStored, warn } from '../kit.ts';

/** One goal for the day, and what's on the list. */
export function today(body: HTMLElement): void {
  let state: Today = parseToday(null, dayKey(Date.now()));
  const goal = h('input', { class: 'goal', type: 'text', maxlength: MAX_TEXT, placeholder: 'One thing that matters today', 'aria-label': 'Today’s goal' });
  const list = h('ul', { class: 'tasks' });
  const add = h('input', { class: 'line-input', type: 'text', maxlength: MAX_TEXT, placeholder: 'Add a to-do', 'aria-label': 'Add a to-do' });
  const note = h('p', { class: 'hint', role: 'status' });
  body.append(goal, list, add, note);

  const save = (next: Today) => {
    state = next;
    draw();
    chrome.storage.sync.set({ [TODAY_KEY]: next }).then(
      () => (note.textContent = ''),
      (err: unknown) => {
        warn('save the to-do list')(err);
        note.textContent = 'Couldn’t save that. Try again in a minute.';
      },
    );
  };
  function draw(): void {
    if (document.activeElement !== goal) goal.value = state.goal;
    list.replaceChildren(
      ...state.tasks.map((t) => {
        const box = h('input', { type: 'checkbox', checked: t.done });
        box.addEventListener('change', () => save({ ...state, tasks: state.tasks.map((o) => (o.id === t.id ? { ...o, done: box.checked } : o)) }));
        return h('li', {}, h('label', {}, box, h('span', {}, t.text)), iconButton(`Remove “${t.text}”`, ICONS.close, () => save({ ...state, tasks: state.tasks.filter((o) => o.id !== t.id) }), 'icon-btn is-small'));
      }),
    );
  }
  async function load(): Promise<void> {
    state = parseToday((await chrome.storage.sync.get(TODAY_KEY))[TODAY_KEY], dayKey(Date.now()));
    draw();
  }
  goal.addEventListener('change', () => save({ ...state, goal: goal.value.trim() }));
  goal.addEventListener('keydown', (e) => e.key === 'Enter' && goal.blur());
  add.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.isComposing || !add.value.trim()) return;
    if (state.tasks.length >= MAX_TASKS) return void (note.textContent = `That’s ${MAX_TASKS}. Finish one first.`);
    save(addTask(state, add.value, crypto.randomUUID().slice(0, 8)));
    add.value = '';
    list.scrollTop = list.scrollHeight;
  });
  load().catch(warn('load the to-do list'));
  onStored([TODAY_KEY], () => void load().catch(warn('load the to-do list')));
  // A tab left open overnight starts the new day when it's looked at again.
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && state.day !== dayKey(Date.now())) void load().catch(warn('load the to-do list'));
  });
}
