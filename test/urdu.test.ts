import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { isUrdu, parseUrduWords, readUrdu, URDU_FILE } from '../src/shared/urdu.ts';

const words = parseUrduWords(readFileSync(new URL(`../public/${URDU_FILE}`, import.meta.url), 'utf8'));

test('the word list loads, without its heading', () => {
  assert.ok(words.size > 10_000);
  assert.equal(words.get('محبت'), 'mohabbat');
  assert.equal([...words.keys()].some((w) => /[#a-z]/.test(w)), false);
});

test('Urdu reads the way Verglas spells Hindi', () => {
  assert.equal(readUrdu('یہ کتاب اچھی نہیں تھی', words), 'yeh kitaab achhi nahi thi');
  assert.equal(readUrdu('گلیوں میں بارش', words), 'galiyon mein baarish');
});

test('"main" is I and "mein" is in, by the word before', () => {
  assert.equal(readUrdu('میں گھر میں تھا', words), 'main ghar mein tha');
  assert.equal(readUrdu('جب میں آیا', words), 'jab main aaya');
});

test('one word is "kya" as a question and "kiya" for a thing done', () => {
  assert.equal(readUrdu('کیا ہوا؟', words), 'kya hua?');
  assert.equal(readUrdu('میں کیا کروں', words), 'main kya karoon');
  assert.equal(readUrdu('یہ کیا ہے', words), 'yeh kya hai');
  assert.equal(readUrdu('یہ کام کیا', words), 'yeh kaam kiya');
  assert.equal(readUrdu('وعدہ کیا تھا', words), 'waada kiya tha');
});

test('Punjabi in Urdu script reads as Punjabi', () => {
  assert.equal(readUrdu('تینوں وی نوں ہووے', words), 'tainu vi nu hove');
  assert.equal(readUrdu('تُو تو', words), 'tu toh');
});

test('endings and joined words lean on the word they belong to', () => {
  const few = new Map([['کتاب', 'kitaab'], ['مجھ', 'mujh']]);
  assert.equal(readUrdu('کتابوں کتابیں مجھکو', few), 'kitaabon kitaabein mujhko');
});

test('a word nobody listed is guessed, and other scripts are left alone', () => {
  assert.equal(readUrdu('hello فلک', new Map()), 'hello falak');
});

test('Urdu is told from Arabic and Persian by its own letters', () => {
  assert.equal(isUrdu('یہ کیا ہے'), true);
  assert.equal(isUrdu('حبيبي يا نور العين'), false);
  assert.equal(isUrdu('دوستت دارم'), false);
});
