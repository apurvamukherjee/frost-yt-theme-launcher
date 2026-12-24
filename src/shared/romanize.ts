/**
 * Lyrics in Latin letters, worked out here on the computer: Hindi, Bengali, Punjabi,
 * Gujarati, Marathi, Odia, Tamil, Telugu, Kannada, Malayalam, Korean, kana, Cyrillic and Greek.
 * The spelling is the everyday kind people sing from ("tum hi ho"), not a scholarly transliteration.
 */

/* ---- Indic scripts ----
 * Unicode lays these nine scripts out in parallel 128-character blocks, so one table keyed by
 * the offset within a block covers all of them; `Indic` holds what differs. */

interface Indic {
  /** The vowel a bare consonant carries. */
  inherent: 'a' | 'o';
  /** Northern languages drop most unwritten vowels when spoken: k-a-m-a-r-aa is "kamra". */
  dropsVowels: boolean;
  /** Sounds that differ from the shared table, by offset. */
  own?: Readonly<Record<number, string>>;
  /** Consonants written with a dot beneath (nukta). */
  dotted?: Readonly<Record<number, string>>;
  /** The anusvara at the end of a word. */
  finalNasal: 'n' | 'm' | 'ng';
}

const CONSONANTS: Readonly<Record<number, string>> = {
  0x15: 'k', 0x16: 'kh', 0x17: 'g', 0x18: 'gh', 0x19: 'n', 0x1a: 'ch', 0x1b: 'chh', 0x1c: 'j', 0x1d: 'jh', 0x1e: 'ny',
  0x1f: 't', 0x20: 'th', 0x21: 'd', 0x22: 'dh', 0x23: 'n', 0x24: 't', 0x25: 'th', 0x26: 'd', 0x27: 'dh', 0x28: 'n', 0x29: 'n',
  0x2a: 'p', 0x2b: 'ph', 0x2c: 'b', 0x2d: 'bh', 0x2e: 'm', 0x2f: 'y', 0x30: 'r', 0x31: 'r', 0x32: 'l', 0x33: 'l', 0x34: 'zh',
  0x35: 'v', 0x36: 'sh', 0x37: 'sh', 0x38: 's', 0x39: 'h',
  0x58: 'q', 0x59: 'kh', 0x5a: 'g', 0x5b: 'z', 0x5c: 'd', 0x5d: 'dh', 0x5e: 'f', 0x5f: 'y',
};
const DOTTED: Readonly<Record<number, string>> = { 0x15: 'q', 0x16: 'kh', 0x17: 'g', 0x1c: 'z', 0x21: 'd', 0x22: 'dh', 0x28: 'n', 0x2b: 'f', 0x2f: 'y', 0x30: 'r', 0x32: 'l', 0x33: 'l', 0x38: 'sh' };

/** Vowels by the offset of their independent letter; the sign that follows a consonant sits 0x38 later. */
const VOWELS: Readonly<Record<number, string>> = {
  0x05: 'a', 0x06: 'aa', 0x07: 'i', 0x08: 'ee', 0x09: 'u', 0x0a: 'oo', 0x0b: 'ri', 0x0c: 'li', 0x0d: 'e', 0x0e: 'e', 0x0f: 'e', 0x10: 'ai',
  0x11: 'o', 0x12: 'o', 0x13: 'o', 0x14: 'au',
};

const NORTH: Indic = { inherent: 'a', dropsVowels: true, finalNasal: 'n' };
const SOUTH: Indic = { inherent: 'a', dropsVowels: false, finalNasal: 'm' };
const BENGALI: Indic = {
  inherent: 'o',
  dropsVowels: true,
  finalNasal: 'ng',
  own: { 0x06: 'a', 0x08: 'i', 0x0a: 'u', 0x10: 'oi', 0x14: 'ou', 0x19: 'ng', 0x2f: 'j', 0x5c: 'r', 0x5d: 'rh', 0x70: 'r', 0x71: 'v' },
  dotted: { 0x21: 'r', 0x22: 'rh', 0x2f: 'y' },
};
const BLOCKS: Readonly<Record<number, Indic>> = {
  0x0900: NORTH,
  0x0980: BENGALI,
  0x0a00: NORTH,
  0x0a80: NORTH,
  0x0b00: { ...NORTH, dropsVowels: false },
  0x0b80: SOUTH,
  0x0c00: SOUTH,
  0x0c80: SOUTH,
  0x0d00: SOUTH,
};
const GURMUKHI = 0x0a00;
const TAMIL = 0x0b80;

/** Malayalam's standalone final consonants. */
const CHILLU: Readonly<Record<number, string>> = { 0x7a: 'n', 0x7b: 'n', 0x7c: 'r', 0x7d: 'l', 0x7e: 'l', 0x7f: 'k' };

/** Everyday spellings the rules can't reach. */
const HABITS: Readonly<Record<string, string>> = { में: 'mein', यह: 'yeh', वह: 'woh', वो: 'woh', हमसफर: 'hamsafar', हमसफ़र: 'hamsafar', ॐ: 'om' };

interface Syllable {
  /** Consonants before the vowel, already in Latin letters; '' for a vowel on its own. */
  on: string[];
  vowel: string;
  /** The vowel is the unwritten one, so it may be dropped. */
  inherent: boolean;
  /** Letters that close the syllable: a nasal, a visarga, a doubled consonant's first half. */
  coda: string;
}

function readSyllables(word: string, base: number, script: Indic): Syllable[] {
  const out: Syllable[] = [];
  const cps = [...word].map((c) => c.codePointAt(0)! - base);
  const last = () => out[out.length - 1];
  let joining = false;
  let double = false;
  for (let i = 0; i < cps.length; i++) {
    const c = cps[i];
    const dot = cps[i + 1] === 0x3c;
    let cons = dot ? (script.dotted?.[c] ?? DOTTED[c]) : undefined;
    cons ??= c >= 0x15 ? (script.own?.[c] ?? CONSONANTS[c]) : undefined;
    if (base === 0x0980 && c === 0x4e) cons = 't';
    if (cons !== undefined) {
      if (dot) i++;
      // Bengali's joined y is a y, though the letter alone is a j.
      if (base === 0x0980 && c === 0x2f && joining) cons = 'y';
      const on = double ? [cons[0], cons] : [cons];
      double = false;
      if (joining && last()) last().on.push(...on);
      else out.push({ on, vowel: script.inherent, inherent: true, coda: '' });
      joining = false;
      if (base === 0x0980 && c === 0x4e) Object.assign(last(), { vowel: '', inherent: false });
      continue;
    }
    if (base === 0x0d00 && CHILLU[c]) {
      out.push({ on: [CHILLU[c]], vowel: '', inherent: false, coda: '' });
      continue;
    }
    if (c === 0x4d) {
      // A virama silences the vowel and joins the next consonant, or ends the word.
      if (last()) Object.assign(last(), { vowel: '', inherent: false });
      joining = i + 1 < cps.length;
      if (joining && last()) Object.assign(last(), { vowel: script.inherent, inherent: true });
      continue;
    }
    const sign = c >= 0x3e && c <= 0x4c;
    const key = sign ? c - 0x38 : c;
    const vowel = script.own?.[key] ?? VOWELS[key];
    if (vowel !== undefined) {
      if (sign && last()) Object.assign(last(), { vowel, inherent: false });
      else out.push({ on: [], vowel, inherent: false, coda: '' });
    } else if (c === 0x01 || c === 0x02 || (base === GURMUKHI && c === 0x70)) {
      // Which nasal depends on what follows, so mark it for now.
      if (last()) last().coda = c === 0x01 ? 'n' : 'N';
    } else if (c === 0x03) {
      if (last()) last().coda = 'h';
    } else if (base === GURMUKHI && c === 0x71) double = true;
  }
  return out;
}

/** Tamil writes one letter for k/g, ch/s/j, t/d and p/b; the place in the word tells which. */
function voiceTamil(syllables: Syllable[]): void {
  const flat = syllables.flatMap((s) => s.on.map((_, k) => ({ s, k })));
  flat.forEach(({ s, k }, i) => {
    const c = s.on[k];
    const before = i > 0 ? flat[i - 1].s.on[flat[i - 1].k] : '';
    const joined = k > 0;
    const doubled = (joined && before === c) || s.on[k + 1] === c;
    const nasal = joined && /^(n|m|ny)$/.test(before);
    const first = i === 0 && s === syllables[0];
    if (doubled) return;
    if (c === 'k') s.on[k] = first ? 'k' : 'g';
    else if (c === 'ch') s.on[k] = nasal ? 'j' : 's';
    else if (c === 't' && !joined) s.on[k] = first ? 'th' : 'dh';
    else if (c === 't' && nasal) s.on[k] = 'dh';
    else if (c === 'p') s.on[k] = first ? 'p' : 'b';
  });
}

/** Drop the unwritten vowels a northern speaker drops: the last one, then every other one where a cluster stays easy to say. */
function dropVowels(s: Syllable[]): void {
  const end = s[s.length - 1];
  const spoken = (x: Syllable | undefined) => !!x && x.vowel !== '';
  if (end?.inherent && !end.coda && s.length > 1) {
    // "mitra" and "satya" keep theirs; "dard" and "waqt" don't.
    if (!(end.on.length > 1 && /^[ryv]/.test(end.on[end.on.length - 1]))) end.vowel = '';
  }
  for (let i = s.length - 2; i > 0; i--) {
    const [prev, cur, next] = [s[i - 1], s[i], s[i + 1]];
    if (cur.inherent && !cur.coda && cur.on.length === 1 && spoken(prev) && !prev.coda && spoken(next) && next.on.length === 1) cur.vowel = '';
  }
}

const cluster = (on: readonly string[]) =>
  on
    .join('')
    .replace(/^jny/, 'gy')
    .replace(/chchh/, 'chh')
    .replace(/chch/, 'cch')
    .replace(/ny(?=[^aeiouy])/g, 'n');

function indicWord(word: string): string {
  const clean = word.normalize('NFC').replace(/[\u200c\u200d]/g, '');
  const habit = HABITS[clean] ?? HABITS[clean.normalize('NFKC')];
  if (habit) return habit;
  const base = clean.codePointAt(0)! & ~0x7f;
  const script = BLOCKS[base];
  if (!script) return word;
  const s = readSyllables(clean, base, script);
  if (base === TAMIL) voiceTamil(s);
  if (script.dropsVowels) dropVowels(s);
  const single = s.filter((x) => x.vowel).length === 1;
  return s
    .map((x, i) => {
      const next = s[i + 1];
      const ends = !next;
      let v = x.vowel;
      // Long vowels are written short at the end of a word ("meri", "tera"), but not in "haan" or "hoon".
      const short = ends && !(single && x.coda) && (script.dropsVowels || !single);
      if (short && (x.on.length || i)) v = v === 'aa' ? 'a' : v === 'ee' ? 'i' : v === 'oo' ? 'u' : v;
      let coda = x.coda;
      if (coda === 'N') coda = ends || (script.finalNasal === 'ng' && !!next) ? script.finalNasal : /^[pbm]/.test(next.on[0] ?? '') ? 'm' : 'n';
      return cluster(x.on) + v + coda;
    })
    .join('');
}

/* ---- Korean: Revised Romanization, with the sound changes between syllables ---- */

const LEAD = ['g', 'kk', 'n', 'd', 'tt', 'r', 'm', 'b', 'pp', 's', 'ss', '', 'j', 'jj', 'ch', 'k', 't', 'p', 'h'];
const MID = ['a', 'ae', 'ya', 'yae', 'eo', 'e', 'yeo', 'ye', 'o', 'wa', 'wae', 'oe', 'yo', 'u', 'wo', 'we', 'wi', 'yu', 'eu', 'ui', 'i'];
const TAIL = ['', 'k', 'k', 'k', 'n', 'n', 'n', 't', 'l', 'k', 'm', 'l', 'l', 'l', 'p', 'l', 'm', 'p', 'p', 't', 't', 'ng', 't', 't', 'k', 't', 'p', 't'];
/** A final consonant carried over to a syllable that starts with a vowel. */
const CARRY = ['', 'g', 'kk', 'ks', 'n', 'nj', 'n', 'd', 'r', 'lg', 'lm', 'lb', 'ls', 'lt', 'lp', 'r', 'm', 'b', 'ps', 's', 'ss', 'ng', 'j', 'ch', 'k', 't', 'p', ''];
const LEAD_NONE = 11;
const LEAD_H = 18;
const HARDER: Readonly<Record<string, string>> = { g: 'k', d: 't', j: 'ch', b: 'p' };

function hangul(word: string): string {
  const syl = [...word].map((c) => {
    const n = c.codePointAt(0)! - 0xac00;
    return { lead: Math.floor(n / 588), mid: Math.floor((n % 588) / 28), tail: n % 28 };
  });
  let out = '';
  let onset = '';
  syl.forEach((s, i) => {
    out += (i === 0 ? LEAD[s.lead] : onset) + MID[s.mid];
    const next = syl[i + 1];
    if (!next) {
      out += TAIL[s.tail];
      return;
    }
    let tail = TAIL[s.tail];
    onset = LEAD[next.lead];
    const softH = s.tail === 27 || s.tail === 6 || s.tail === 15; // ㅎ, ㄶ, ㅀ
    if (s.tail && next.lead === LEAD_NONE) {
      if (s.tail === 21) return void (out += 'ng');
      onset = CARRY[s.tail];
      tail = '';
    } else if (softH && HARDER[onset]) {
      onset = HARDER[onset];
      tail = s.tail === 27 ? '' : tail;
    } else if (next.lead === LEAD_H && /^[ktp]$/.test(tail)) {
      onset = tail === 't' && s.tail === 22 ? 'ch' : tail;
      tail = '';
    } else if (onset === 'n' || onset === 'm') {
      tail = tail === 'k' ? 'ng' : tail === 't' ? 'n' : tail === 'p' ? 'm' : tail;
      if (tail === 'l' && onset === 'n') onset = 'l';
    } else if (onset === 'r') {
      if (tail === 'l' || tail === 'n') tail = onset = 'l';
      else if (tail) {
        onset = 'n';
        tail = tail === 'k' ? 'ng' : tail === 't' ? 'n' : tail === 'p' ? 'm' : tail;
      }
    }
    out += tail;
  });
  return out;
}

/* ---- Japanese kana (Hepburn) ---- */

const KANA: Readonly<Record<string, string>> = Object.fromEntries(
  (
    'あa いi うu えe おo かka きki くku けke こko がga ぎgi ぐgu げge ごgo さsa しshi すsu せse そso ざza じji ずzu ぜze ぞzo たta ちchi つtsu てte とto ' +
    'だda ぢji づzu でde どdo なna にni ぬnu ねne のno はha ひhi ふfu へhe ほho ばba びbi ぶbu べbe ぼbo ぱpa ぴpi ぷpu ぺpe ぽpo まma みmi むmu めme もmo ' +
    'やya ゆyu よyo らra りri るru れre ろro わwa ゐi ゑe をo んn ゔvu ぁa ぃi ぅu ぇe ぉo ゃya ゅyu ょyo'
  )
    .split(' ')
    .map((p) => [p[0], p.slice(1)]),
);

function kana(run: string): string {
  // Katakana sits exactly 0x60 above hiragana.
  const s = run.replace(/[\u30a1-\u30f4]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
  let out = '';
  let double = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === 'っ') {
      double = true;
      continue;
    }
    if (c === 'ー') {
      out += /[aeiou]$/.test(out) ? out.slice(-1) : '';
      continue;
    }
    let r = KANA[c] ?? c;
    const small = s[i + 1];
    if (/[ゃゅょ]/.test(small ?? '') && r.endsWith('i')) {
      r = /^(shi|chi|ji)$/.test(r) ? r.slice(0, -1) + KANA[small][1] : r.slice(0, -1) + KANA[small];
      i++;
    } else if (/[ぁぃぇぉ]/.test(small ?? '') && /^(fu|vu|te|de|shi|chi|ji|u)$/.test(r)) {
      r = (r === 'u' ? 'w' : r.replace(/[aeiou]$/, '')) + KANA[small];
      i++;
    }
    if (double) {
      r = (r.startsWith('ch') ? 't' : r[0]) + r;
      double = false;
    }
    out += r;
  }
  return out;
}

/* ---- Cyrillic and Greek ---- */

const table = (s: string): Readonly<Record<string, string>> => Object.fromEntries(s.split(' ').map((p) => [p[0], p.slice(1)]));
const CYRILLIC = table(
  'аa бb вv гg дd еe ёyo жzh зz иi йy кk лl мm нn оo пp рr сs тt уu фf хkh цts чch шsh щshch ъ ыy ь эe юyu яya іi їyi єye ґg ўu јj љlj њnj ћc ђdj џdz',
);
const GREEK = table('αa βv γg δd εe ζz ηi θth ιi κk λl μm νn ξx οo πp ρr σs ςs τt υy φf χch ψps ωo');

const letters = (map: Readonly<Record<string, string>>) => (run: string) =>
  [...run]
    .map((c) => {
      const low = c.toLowerCase();
      const r = map[low] ?? c;
      return c === low ? r : r.charAt(0).toUpperCase() + r.slice(1);
    })
    .join('');

const greek = (run: string) =>
  letters(GREEK)(
    run
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .replace(/ου/gi, 'u')
      .replace(/μπ/gi, 'b')
      .replace(/ντ/gi, 'nt')
      .replace(/γγ|γκ/gi, 'ng'),
  );

/* ---- Putting it together ---- */

const RULES: readonly [RegExp, (run: string) => string][] = [
  [/[\u0964\u0965]/g, () => '.'],
  [/[\u0900-\u0963\u0970-\u0d7f\u200c\u200d]+/g, (w) => (/[\u0900-\u0d7f]/.test(w) ? indicWord(w) : '')],
  [/[\uac00-\ud7a3]+/g, hangul],
  [/[\u3041-\u3096\u30a1-\u30fa\u30fc]+/g, kana],
  [/[\u0400-\u04ff]+/g, letters(CYRILLIC)],
  [/[\u0370-\u03ff\u1f00-\u1fff]+/g, greek],
];

/** Letters no table here can read: Chinese characters, and scripts that leave their vowels out. */
const UNREADABLE = /[\p{Script=Han}\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}\p{Script=Tibetan}\p{Script=Ethiopic}]/u;

/** `text` in Latin letters, or null when it already is, or can't be read whole. */
export function romanize(text: string): string | null {
  if (UNREADABLE.test(text)) return null;
  let out = text;
  for (const [run, read] of RULES) out = out.replace(run, read);
  if (out === text) return null;
  return out.replace(/\p{L}/u, (c) => c.toUpperCase());
}

/**
 * One romanised line (or null) per lyric line. Null for the whole song when it's in Latin letters
 * already, or when too much of it can't be read: half-romanised lyrics are worse than none.
 */
export function romanizeAll(lines: readonly string[]): (string | null)[] | null {
  const out = lines.map(romanize);
  const done = out.filter(Boolean).length;
  const unread = lines.filter((l) => UNREADABLE.test(l)).length;
  return done > 0 && unread <= done * 0.15 ? out : null;
}
