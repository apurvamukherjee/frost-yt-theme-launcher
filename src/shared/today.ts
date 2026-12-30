/** The day's one goal and its to-dos. Synced, so all of it has to fit in one of Chrome's 8 KB items. */
export const TODAY_KEY = 'verglas:today';
export const MAX_TASKS = 20;
export const MAX_TEXT = 100;

export interface Task {
  id: string;
  text: string;
  done: boolean;
}
export interface Today {
  day: string;
  goal: string;
  tasks: Task[];
}

const words = (v: unknown) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, MAX_TEXT) : '');

/** What's stored, as it stands on `day`: a new day starts without yesterday's goal and finished tasks, and keeps the rest. */
export function parseToday(v: unknown, day: string): Today {
  const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
  const tasks = (Array.isArray(o.tasks) ? (o.tasks as unknown[]) : []).flatMap((t): Task[] => {
    const r = (t && typeof t === 'object' ? t : {}) as Record<string, unknown>;
    const text = words(r.text);
    return text && typeof r.id === 'string' ? [{ id: r.id, text, done: r.done === true }] : [];
  });
  const fresh = o.day !== day;
  return { day, goal: fresh ? '' : words(o.goal), tasks: tasks.filter((t) => !fresh || !t.done).slice(0, MAX_TASKS) };
}

export function addTask(today: Today, text: string, id: string): Today {
  const clean = words(text);
  return clean && today.tasks.length < MAX_TASKS ? { ...today, tasks: [...today.tasks, { id, text: clean, done: false }] } : today;
}
