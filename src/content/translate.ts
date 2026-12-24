/**
 * Translates lyrics with the translator built into Chrome (138 and later). It runs on this computer:
 * Chrome downloads a language once, and no lyrics are sent anywhere.
 */

interface Pair {
  sourceLanguage: string;
  targetLanguage: string;
}
interface Session {
  translate(text: string): Promise<string>;
  destroy?(): void;
}
interface TranslatorApi {
  availability(p: Pair): Promise<string>;
  create(p: Pair & { monitor?(m: EventTarget): void }): Promise<Session>;
}

function api(): TranslatorApi | null {
  const v: unknown = Reflect.get(globalThis, 'Translator');
  return v && (typeof v === 'function' || typeof v === 'object') && 'create' in v && 'availability' in v ? (v as TranslatorApi) : null;
}

export const canTranslate = (): boolean => api() !== null;

export type TranslateStatus =
  | { is: 'off' }
  /** Already in your language, or a pair Chrome can't do. */
  | { is: 'unavailable' }
  /** Chrome needs a click before it downloads a language. */
  | { is: 'ask' }
  | { is: 'loading'; progress: number }
  | { is: 'on' };

const base = (tag: string) => tag.split('-')[0].toLowerCase();

async function languageOf(text: string): Promise<string | null> {
  const got = await chrome.i18n.detectLanguage(text.slice(0, 2000));
  const best = got.languages.reduce<{ language: string; percentage: number } | null>((a, b) => (!a || b.percentage > a.percentage ? b : a), null);
  return best && best.language !== 'und' && best.percentage >= 50 ? best.language : null;
}

/**
 * Which lines need translating for a reader of `tag`. Songs often mix languages, so when some lines are
 * written in another alphabet, those are the ones; the rest can already be read.
 */
export function foreignLines(lines: readonly string[], tag: string): number[] {
  const worded = lines.flatMap((l, i) => (/\p{L}/u.test(l) ? [i] : []));
  let own: RegExp;
  try {
    own = new RegExp(`\\p{Script=${new Intl.Locale(tag).maximize().script}}`, 'u');
  } catch {
    // Japanese and Korean are written in several scripts at once, which has no single test here.
    return worded;
  }
  const foreign = worded.filter((i) => [...lines[i]].some((c) => /\p{L}/u.test(c) && !own.test(c)));
  return foreign.length ? foreign : worded;
}

export class LyricsTranslator {
  private run = 0;

  /** Stop, and drop any answer still on its way. */
  stop(): void {
    this.run++;
  }

  /**
   * Translate `lines` into the browser's language, one by one, telling `onLine` about each.
   * `clicked` says this is the direct result of a click, which Chrome wants before a download.
   */
  async start(lines: readonly string[], clicked: boolean, onStatus: (s: TranslateStatus) => void, onLine: (i: number, text: string) => void): Promise<void> {
    const run = ++this.run;
    const live = () => run === this.run;
    const say = (s: TranslateStatus) => live() && onStatus(s);
    const translator = api();
    const targetLanguage = base(navigator.language);
    const wanted = foreignLines(lines, navigator.language);
    const source = translator && (await languageOf(wanted.map((i) => lines[i]).join('\n')));
    if (!translator || !source || base(source) === targetLanguage) return void say({ is: 'unavailable' });
    const pair: Pair = { sourceLanguage: source, targetLanguage };
    const ready = await translator.availability(pair);
    if (ready === 'unavailable') return void say({ is: 'unavailable' });
    if (ready !== 'available' && !clicked) return void say({ is: 'ask' });
    if (!live()) return;
    say({ is: 'loading', progress: 0 });
    const session = await translator.create({
      ...pair,
      monitor: (m) => m.addEventListener('downloadprogress', (e) => say({ is: 'loading', progress: Number(Reflect.get(e, 'loaded')) || 0 })),
    });
    say({ is: 'on' });
    // Choruses repeat, so each different line is translated once.
    const done = new Map<string, string>();
    for (const i of wanted) {
      if (!live()) break;
      const line = lines[i];
      const text = done.get(line) ?? (await session.translate(line)).trim();
      done.set(line, text);
      if (live() && text && text.toLowerCase() !== line.trim().toLowerCase()) onLine(i, text);
    }
    session.destroy?.();
  }
}
