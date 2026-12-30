/**
 * Urdu in English letters. Its script leaves most vowels out, so no rule can sound it out the way Hindi's can: the
 * words come from a list, and the rules here only join its endings on and make a readable guess at the rest.
 */

/** The list, one "word spelling" to a line. It's big, so it's only read when a song needs it. */
export type UrduWords = ReadonlyMap<string, string>;

export const URDU_FILE = 'words/urdu.txt';

/** One spelling per letter and mark: Arabic keyboards type ye and kaf their own way, and vowel marks come and go. */
const plain = (word: string): string =>
  word
    .normalize('NFC')
    .replace(/[\u064b-\u0652\u0670\u200c-\u200f]/g, '')
    .replace(/[يى]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[ۂۀه]/g, 'ہ');

export function parseUrduWords(text: string): UrduWords {
  const words = new Map<string, string>();
  for (const row of text.split('\n')) {
    const at = row.indexOf(' ');
    if (at > 0 && !row.startsWith('#')) words.set(row.slice(0, at), row.slice(at + 1));
  }
  return words;
}

/** Arabic, Persian and Urdu share an alphabet. These letters and endings are Urdu's own (or Punjabi's, written in it). */
export const isUrdu = (text: string): boolean => /[ٹڈڑںےھ]/.test(text);

/** Spelled as in the rest of Verglas, whatever the list's writers liked best. */
const HOUSE: Readonly<Record<string, string>> = Object.fromEntries(
  `تو toh, یہ yeh, وہ woh, کہ ki, نہیں nahi, ہوں hoon, دور door, پل pal, جاناں jaanaan, اے ae, من mann, جدائی judai, تنہائی tanhai, سانسیں saansein, ہمارا hamara, ہمیں humein, ماں maa, نا na, ایک ek, ہوئے hue, ہاں haan
  مرے mere, مری meri, مرا mera, ترے tere, تری teri, ترا tera, کل kal, گلی gali, گلیاں galiyaan, گلیوں galiyon, زلفیں zulfein, زلفوں zulfon, کنول kanwal, زلف zulf, ہونٹ honth, ہونٹوں honthon, بانہوں baahon, بانہیں baahein, باہیں baahein, سپنے sapne, ہنستے hanste, اشک ashk, وعدے waade, قسم kasam
  مقدر muqaddar, پرایا paraya, ساجن saajan, سجنا sajna, سوہنا sohna, سوہنی sohni, سوہنیے sohniye, کڑی kudi, چن chann, ندیا nadiya, میخانہ maikhana, چپ chup, دھوکہ dhoka, دھوکا dhoka, بیوفا bewafa, بےوفا bewafa, وفائیں wafaayein, پرچھائی parchhai
  پرچھائیاں parchhaiyaan, زہر zeher, آجا aaja, بازار bazaar, آواز awaaz, سوتی soti, سوتا sota, لاؤ laao, پی pi, کِیا kiya, پاگل pagal, شمع shamma, پروانہ parwana, دلبر dilbar, جانم jaanam, ہمدم humdum, ہمسفر humsafar, لمحہ lamha, ملن milan, جیا jiya, کسے kise, اسے use, اس us, ٹوٹے toote, جانتا jaanta, مانو maano, ٹھہر thehar, جھوم jhoom
  نوں nu, تُو tu, تُوں tu, توں tu, مینوں mainu, تینوں tainu, سانوں saanu, تہانوں tuhanu, وی vi, وے ve, تے te, نئیں nai, کیہہ ki, اوہ oh, ایہہ eh, وچ vich, چ ch, جدوں jadon, کدوں kadon, کویں kiven, جاواں jaavaan, جاوے jaave, ہووے hove, آوے aave, پاوے paave, اگ agg, گلاں gallan, جدائیاں judaiyaan, اکھیاں akhiyan, راتاں raataan
  کروں karoon, رہوں rahoon, دیکھوں dekhoon, چاہوں chaahoon, کہوں kahoon, جاؤں jaaun, یہاں yahaan, وہاں wahaan, جہاں jahaan, کہاں kahaan`
    .split(/,|\n/)
    .map((p) => p.trim().split(' ') as [string, string]),
);

/** Endings that join a word in the list: "baarishon" from "baarish". */
const ENDINGS: readonly (readonly [string, string])[] = [
  ['یاں', 'iyaan'],
  ['یوں', 'iyon'],
  ['ؤں', 'on'],
  ['ئیں', 'yein'],
  ['وں', 'on'],
  ['یں', 'ein'],
  ['ئے', 'ye'],
  ['ئی', 'yi'],
  ['ے', 'e'],
  ['ی', 'i'],
  ['ا', 'a'],
];

const JOINED: readonly (readonly [string, string])[] = [
  ['کو', 'ko'],
  ['سے', 'se'],
  ['گا', 'ga'],
  ['گی', 'gi'],
  ['گے', 'ge'],
  ['تا', 'ta'],
  ['تی', 'ti'],
  ['تے', 'te'],
  ['نا', 'na'],
  ['نے', 'ne'],
];

const CONSONANTS: Readonly<Record<string, string>> = {
  ب: 'b', پ: 'p', ت: 't', ٹ: 't', ث: 's', ج: 'j', چ: 'ch', ح: 'h', خ: 'kh', د: 'd', ڈ: 'd', ذ: 'z', ر: 'r', ڑ: 'd', ز: 'z', ژ: 'zh', س: 's', ش: 'sh', ص: 's', ض: 'z', ط: 't', ظ: 'z',
  غ: 'gh', ف: 'f', ق: 'q', ک: 'k', گ: 'g', ل: 'l', م: 'm', ن: 'n', ں: 'n', ہ: 'h', و: 'v', ی: 'y',
};

/** A word that isn't in the list, by its letters: a short a goes wherever two consonants would meet. */
function guess(word: string): string {
  let out = '';
  /** The last thing written was a consonant still waiting for its vowel. */
  let open = false;
  const letters = [...word];
  letters.forEach((c, i) => {
    const last = i === letters.length - 1;
    const vowel = c === 'آ' ? 'aa' : c === 'ا' ? (last && i ? 'a' : i ? 'aa' : 'a') : c === 'ے' ? 'e' : c === 'ی' && i && (last || open) ? 'i' : c === 'و' && i && open ? 'o' : c === 'ہ' && last && open ? 'a' : c === 'ع' && !i ? 'a' : null;
    if (vowel) {
      out += vowel;
      open = false;
    } else if (c === 'ھ') out += open ? 'h' : '';
    else if (c === 'ئ' || c === 'ؤ') {
      out += c === 'ئ' ? 'y' : 'o';
      open = false;
    } else if (CONSONANTS[c]) {
      if (open && !(last && c === 'ں')) out += 'a';
      out += CONSONANTS[c];
      open = true;
    }
  });
  return out;
}

function read(word: string, words: UrduWords): string {
  const w = plain(word);
  const known = HOUSE[word.normalize('NFC')] ?? HOUSE[w] ?? words.get(w);
  if (known) return known;
  for (const [end, said] of ENDINGS) {
    const stem = w.endsWith(end) && w.length - end.length > 1 ? words.get(w.slice(0, -end.length)) : undefined;
    if (stem) return stem.replace(/[aeiou]$/, '') + said;
  }
  // Some words are typed joined to the one before: "mujhko", "karega".
  for (const [end, said] of JOINED) {
    const stem = w.endsWith(end) && w.length - end.length > 1 ? words.get(w.slice(0, -end.length)) : undefined;
    if (stem) return stem + said;
  }
  return guess(w);
}

const MARKS: Readonly<Record<string, string>> = { '۔': '.', '،': ',', '؟': '?', '؛': ';' };

/** Words that "main" (I) follows; after anything else میں is "mein" (in). */
const BEFORE_I = /^(?:aur|ki|toh|ke|jab|tab|agar|magar|par|phir|kya|jo|kyun|haan|ab|ya|lekin|hoon|o)$/;

/** کیا is "kiya" (did) before the first of these. Before the second it's that after a noun ("pyaar kiya"), and "kya" (what) everywhere else. */
const AFTER_DID = /^(?:گیا|جاتا|جائے|جا)$/;
const AFTER_EITHER = /^(?:|ہے|ہیں|تھا|تو|اور|کہ)$/;
const PRONOUN = /^(?:main|mein|tu|tum|hum|woh|yeh|hai|ko|bhi|kisne|dil)$/;

/** A line of Urdu script in English letters. Other scripts in it are left alone. */
export function readUrdu(line: string, words: UrduWords): string {
  let before = '';
  return line
    .replace(/[۔،؟؛]/g, (c) => MARKS[c])
    .replace(/[۰-۹٠-٩]/g, (c) => String(c.charCodeAt(0) & 0xf))
    .replace(/[\p{Script=Arabic}\u064b-\u0652\u200c-\u200f]+/gu, (run, at: number, all: string) => {
      const starts = !before || BEFORE_I.test(before);
      const after = plain(/^\s*(\p{Script=Arabic}*)/u.exec(all.slice(at + run.length))![1]);
      let said = read(run, words);
      if (plain(run) === 'میں') said = starts ? 'main' : 'mein';
      else if (run === 'تو' && after === 'نے') said = 'tu';
      else if (run === 'کیا') {
        said = AFTER_DID.test(after) || (AFTER_EITHER.test(after) && !starts && !PRONOUN.test(before)) ? 'kiya' : 'kya';
      }
      before = said;
      return said;
    });
}
