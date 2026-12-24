import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { foreignLines, LyricsTranslator, type TranslateStatus } from '../src/content/translate.ts';

/** Stand-ins for Chrome: a translator that marks what it was given, and a detector that knows two scripts. */
function chromeWith(availability: string): { created: number; asked: string[]; pairs: unknown[] } {
  const seen = { created: 0, asked: [] as string[], pairs: [] as unknown[] };
  Object.defineProperty(globalThis, 'navigator', { value: { language: 'en-GB' }, configurable: true });
  Reflect.set(globalThis, 'chrome', {
    i18n: {
      detectLanguage: async (text: string) => ({ languages: [{ language: /\p{Script=Deva}/u.test(text) ? 'hi' : /ñ/.test(text) ? 'es' : 'en', percentage: 90 }] }),
    },
  });
  Reflect.set(globalThis, 'Translator', {
    availability: async (pair: unknown) => {
      seen.pairs.push(pair);
      return availability;
    },
    create: async () => {
      seen.created++;
      return {
        translate: async (line: string) => {
          seen.asked.push(line);
          return `<${line}>`;
        },
      };
    },
  });
  return seen;
}
afterEach(() => Reflect.deleteProperty(globalThis, 'Translator'));

async function run(lines: string[], clicked = false): Promise<{ statuses: TranslateStatus['is'][]; out: (string | undefined)[] }> {
  const statuses: TranslateStatus['is'][] = [];
  const out: (string | undefined)[] = lines.map(() => undefined);
  await new LyricsTranslator().start(lines, clicked, (s) => statuses.push(s.is), (i, text) => (out[i] = text));
  return { statuses, out };
}

test('a song in two alphabets has only the lines you can’t read translated', async () => {
  const seen = chromeWith('available');
  const { out } = await run(['Come with me', 'चलो घर चलें', '', 'चलो घर चलें', 'all night long']);
  assert.deepEqual(out, [undefined, '<चलो घर चलें>', undefined, '<चलो घर चलें>', undefined]);
  assert.deepEqual(seen.asked, ['चलो घर चलें'], 'a repeated line is translated once');
  assert.deepEqual(seen.pairs, [{ sourceLanguage: 'hi', targetLanguage: 'en' }]);
});

test('a song in the same alphabet as yours is translated whole', async () => {
  chromeWith('available');
  assert.deepEqual((await run(['Mañana', 'Hasta luego'])).out, ['<Mañana>', '<Hasta luego>']);
});

test('nothing is translated from your own language', async () => {
  const seen = chromeWith('available');
  assert.deepEqual((await run(['Good morning'])).statuses, ['unavailable']);
  assert.equal(seen.created, 0);
});

test('a language is only downloaded after a click', async () => {
  const seen = chromeWith('downloadable');
  assert.deepEqual((await run(['चलो घर चलें'])).statuses, ['ask']);
  assert.equal(seen.created, 0);
  assert.deepEqual((await run(['चलो घर चलें'], true)).statuses, ['loading', 'on']);
  assert.equal(seen.created, 1);
});

test('readers of Japanese and Korean, written in several scripts, get every line looked at', () => {
  assert.deepEqual(foreignLines(['Hello', '…', 'あい'], 'ja'), [0, 2]);
});
