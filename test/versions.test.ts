import assert from 'node:assert/strict';
import { test } from 'node:test';
import { reader } from '../src/shared/english.ts';
import type { LrclibRecord, LyricLine, Lyrics, LyricsQuery } from '../src/shared/lyrics.ts';
import { chooseLyrics } from '../src/shared/versions.ts';

// Every line here was written for these tests.
const HINDI = ['मेरी चाय ठंडी है', 'खिड़की पर बिल्ली सोती है', 'आज बाज़ार बंद रहेगा', 'कल हम पहाड़ देखेंगे', 'जूते घर पर भूल गए'];
const HINGLISH = ['Meri chai thandi hai', 'Khidki pe billi soti hai', 'Aaj bazaar band rahega', 'Kal hum pahad dekhenge', 'Joote ghar par bhool gaye'];
const ENGLISH = ['My tea is cold', 'The cat sleeps on the window', 'The market will be shut today', 'We will see the mountains tomorrow', 'You left the shoes at home'];

const stamp = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${(s % 60).toFixed(2).padStart(5, '0')}`;
const lrc = (lines: readonly string[], shift = 0) => lines.map((l, i) => `[${stamp(10 + i * 5 + shift)}] ${l}`).join('\n');
/** Every word half a second after the one before. */
const byWord = (lines: readonly string[]) => lines.map((l, i) => `[${stamp(10 + i * 5)}]${l.split(' ').map((w, k) => `<${stamp(10 + i * 5 + k * 0.5)}>${w}`).join(' ')} <${stamp(13 + i * 5)}>`).join('\n');

let ids = 0;
const rec = (o: Partial<LrclibRecord>): LrclibRecord => ({ id: ++ids, trackName: 'Song', artistName: 'Artist', albumName: '', duration: 200, instrumental: false, plainLyrics: null, syncedLyrics: null, lyricsfile: null, ...o });
const song: LyricsQuery = { title: 'Song', artist: 'Artist', album: '', duration: 200 };
const choose = (records: LrclibRecord[], q = song) => chooseLyrics(records, q, reader(null));
const texts = (l: Lyrics) => (l.kind === 'synced' ? l.lines.map((x) => x.text) : l);
const wordTimes = (l: LyricLine) => l.words?.map((w) => [w.text, w.start]);

test('English letters win over the same words in Hindi script', () => {
  const got = choose([rec({ syncedLyrics: lrc(HINDI) }), rec({ syncedLyrics: lrc(HINGLISH) })]);
  assert.deepEqual(texts(got.lyrics), HINGLISH);
  assert.equal(got.settled, true);
  assert.ok(got.lyrics.kind === 'synced');
  assert.deepEqual(got.lyrics.native?.map((l) => l.text), HINDI, 'and its own script is still there to switch to');
  assert.deepEqual(got.lyrics.native?.map((l) => l.time), got.lyrics.lines.map((l) => l.time));
});

test('with only Hindi script, Verglas spells it itself and keeps looking', () => {
  const got = choose([rec({ syncedLyrics: lrc(HINDI) })]);
  assert.deepEqual(texts(got.lyrics), ['Meri chai thandi hai', 'Khidki par billi soti hai', 'Aaj bazaar band rahega', 'Kal hum pahaad dekhenge', 'Joote ghar par bhool gaye']);
  assert.equal(got.settled, false);
});

test('Hinglish without times takes the times of the Hindi', () => {
  const got = choose([rec({ syncedLyrics: lrc(HINDI) }), rec({ duration: 260, plainLyrics: HINGLISH.join('\n') })]);
  assert.deepEqual(texts(got.lyrics), HINGLISH);
  assert.equal(got.settled, true);
  assert.ok(got.lyrics.kind === 'synced');
  assert.deepEqual(got.lyrics.lines.map((l) => l.time), [10, 15, 20, 25, 30]);
});

test('Hinglish timed for another recording lends its words and not its times', () => {
  const got = choose([rec({ syncedLyrics: lrc(HINDI) }), rec({ duration: 290, artistName: 'Some Singer', syncedLyrics: lrc(HINGLISH, 42) })]);
  assert.deepEqual(texts(got.lyrics), HINGLISH);
  assert.ok(got.lyrics.kind === 'synced');
  assert.equal(got.lyrics.lines[0].time, 10);
});

test('each respelled word keeps the moment of the word it stands for', () => {
  const got = choose([rec({ syncedLyrics: byWord(HINDI) }), rec({ syncedLyrics: lrc(HINGLISH) })]);
  assert.ok(got.lyrics.kind === 'synced');
  const [first, second] = got.lyrics.lines;
  assert.deepEqual(wordTimes(first), [['Meri ', 10], ['chai ', 10.5], ['thandi ', 11], ['hai', 11.5]]);
  assert.deepEqual(wordTimes(second), [['Khidki ', 15], ['pe ', 15.5], ['billi ', 16], ['soti ', 16.5], ['hai', 17]]);
  assert.equal(second.words!.at(-1)!.end, 18);
});

test('words split another way still share their moments', () => {
  const got = choose([rec({ syncedLyrics: byWord([...HINDI, 'जबतक बारिश है रुको']) }), rec({ plainLyrics: [...HINGLISH, 'Jab tak baarish hai ruko'].join('\n') })]);
  assert.ok(got.lyrics.kind === 'synced');
  const last = got.lyrics.lines.at(-1)!;
  assert.equal(last.text, 'Jab tak baarish hai ruko');
  assert.deepEqual(wordTimes(last), [['Jab tak ', 35], ['baarish ', 35.5], ['hai ', 36], ['ruko', 36.5]]);
});

test('words someone typed come before times for every word', () => {
  // Two lines of five have other words in them, too many to call one the wording of the other.
  const timed = [HINDI[0], 'बाहर लड़का रोटी बेचता है', HINDI[2], 'कल हम नदी चलेंगे', HINDI[4]];
  const got = choose([rec({ syncedLyrics: byWord(timed) }), rec({ syncedLyrics: lrc(HINGLISH) })]);
  assert.deepEqual(texts(got.lyrics), HINGLISH);
  assert.equal(got.settled, true);
  const short = choose([rec({ syncedLyrics: byWord(timed) }), rec({ syncedLyrics: lrc(HINGLISH.slice(0, 4)) })]);
  assert.ok(short.lyrics.kind === 'synced' && short.lyrics.lines.length === 5, 'but not when lines are missing');
});

test('a translation after every line is left out, even when most versions have one', () => {
  const both = HINGLISH.flatMap((l, i) => [l, `And ${ENGLISH[i]}, you know that I love it`]);
  const got = choose([rec({ syncedLyrics: lrc(both) }), rec({ syncedLyrics: lrc(both, 0.1) }), rec({ syncedLyrics: lrc(HINGLISH, 0.2) })]);
  assert.deepEqual(texts(got.lyrics), HINGLISH);
});

test('a version with a translation between its lines lends only the sung words', () => {
  // The Hindi has two lines in one, so the other's translation falls in the middle of it.
  const joined = [`${HINDI[0]} ${HINDI[1]}`, ...HINDI.slice(2)];
  const both = HINGLISH.flatMap((l, i) => [l, `And ${ENGLISH[i]}, you know that I love it`]);
  const got = choose([rec({ syncedLyrics: lrc(joined) }), rec({ plainLyrics: both.join('\n') })]);
  assert.deepEqual(texts(got.lyrics), [`${HINGLISH[0]} ${HINGLISH[1]}`, ...HINGLISH.slice(2)]);
});

test('a version with only some of the lines still lends those', () => {
  const got = choose([rec({ syncedLyrics: lrc(HINDI) }), rec({ plainLyrics: [HINGLISH[1], HINGLISH[2], HINGLISH[3]].join('\n') })]);
  assert.deepEqual(texts(got.lyrics), [HINGLISH[0], HINGLISH[1], HINGLISH[2], HINGLISH[3], HINGLISH[4]]);
  assert.equal(got.settled, false, 'so the looking goes on');
});

test('a word sung in parts is spelled across the same parts', () => {
  const file = "version: '1.0'\nlines:\n" + HINDI.map((l, i) => `- text: ${l}\n  start_ms: ${10000 + i * 5000}\n  words:\n${(i ? [l] : ['मे', 'री ', 'चाय ', 'ठंडी ', 'है']).map((w, k) => `  - text: '${w}'\n    start_ms: ${10000 + i * 5000 + k * 400}\n    end_ms: ${10400 + i * 5000 + k * 400}\n`).join('')}`).join('');
  const got = choose([rec({ lyricsfile: file })]);
  assert.ok(got.lyrics.kind === 'synced');
  assert.deepEqual(wordTimes(got.lyrics.lines[0]), [['Me', 10], ['ri ', 10.4], ['chai ', 10.8], ['thandi ', 11.2], ['hai', 11.6]]);
});

test('a chorus typed out once is spelled the same every time', () => {
  const got = choose([rec({ syncedLyrics: lrc([...HINDI, HINDI[1]]) }), rec({ plainLyrics: HINGLISH.join('\n') })]);
  assert.deepEqual(texts(got.lyrics), [...HINGLISH, HINGLISH[1]]);
});

test('a translation is not the lyrics, in whichever order it comes', () => {
  const hindi = [rec({ syncedLyrics: lrc(HINDI) }), rec({ syncedLyrics: lrc(HINDI) })];
  const english = rec({ syncedLyrics: lrc(ENGLISH) });
  assert.equal((texts(choose([english, ...hindi]).lyrics) as string[])[0], 'Meri chai thandi hai');
  // With one of each there's only the title to go by, and then that people translate into English.
  assert.equal((texts(choose([english, hindi[0]], { ...song, title: 'Billi' }).lyrics) as string[])[0], 'Meri chai thandi hai');
  assert.equal((texts(choose([english, hindi[0]]).lyrics) as string[])[0], 'Meri chai thandi hai');
  assert.deepEqual(texts(choose([rec({ syncedLyrics: lrc(HINDI) }), english, rec({ syncedLyrics: lrc(ENGLISH) })]).lyrics), ENGLISH, 'an English song someone put into Hindi');
});

test('a version with its translation between the lines gives way to a clean one', () => {
  const both = HINGLISH.flatMap((l, i) => [l, ENGLISH[i]]);
  assert.deepEqual(texts(choose([rec({ syncedLyrics: lrc(both) }), rec({ syncedLyrics: lrc(HINGLISH) }), rec({ syncedLyrics: lrc(HINGLISH) })]).lyrics), HINGLISH);
});

test('lines that differ keep their own words', () => {
  const other = [...HINGLISH];
  other[2] = 'Something else entirely different here';
  const got = choose([rec({ syncedLyrics: lrc(HINDI) }), rec({ plainLyrics: other.join('\n') })]);
  assert.deepEqual(texts(got.lyrics), HINGLISH.map((l, i) => (i === 2 ? 'Aaj bazaar band rahega' : l)));
});

test('lines already in English stay as they are, and so do scripts Verglas cannot read', () => {
  assert.deepEqual(texts(choose([rec({ syncedLyrics: lrc(['तुम ही हो', 'Dance all night', 'मेरे दिल में']) })]).lyrics), ['Tum hi ho', 'Dance all night', 'Mere dil mein']);
  const kanji = ['朝の電車', '夜の公園', '白い猫'];
  assert.deepEqual(texts(choose([rec({ syncedLyrics: lrc(kanji) })]).lyrics), kanji);
  const romaji = ['Asa no densha', 'Yoru no kouen', 'Shiroi neko'];
  assert.deepEqual(texts(choose([rec({ syncedLyrics: lrc(kanji) }), rec({ syncedLyrics: lrc(kanji) }), rec({ syncedLyrics: lrc(romaji) })]).lyrics), romaji, 'unless someone typed it');
});

test('a namesake by someone else is not this song', () => {
  assert.deepEqual(choose([rec({ artistName: 'Nobody Known', syncedLyrics: lrc(HINGLISH) })]).lyrics, { kind: 'none' });
  assert.equal(choose([rec({ artistName: 'Nobody Known', albumName: 'The Film', syncedLyrics: lrc(HINGLISH) })], { ...song, album: 'The Film' }).lyrics.kind, 'synced');
  assert.equal(choose([rec({ artistName: 'Second Singer', syncedLyrics: lrc(HINGLISH) })], { ...song, artist: 'Composer, Second Singer' }).lyrics.kind, 'synced');
});

test('synced lyrics have to match the length', () => {
  const far = rec({ duration: 260, syncedLyrics: '[00:01.00]wrong' });
  const near = rec({ duration: 201.5, syncedLyrics: '[00:01.00]right' });
  assert.deepEqual(choose([far, near]).lyrics, { kind: 'synced', lines: [{ time: 1, text: 'right' }] });
  assert.equal(choose([rec({ duration: 999, syncedLyrics: '[00:01.00]a' })], { ...song, duration: 0 }).lyrics.kind, 'synced', 'an unknown length accepts any');
});

test('plain words are the fallback, from the same artist at any length', () => {
  assert.deepEqual(choose([rec({ duration: 260, syncedLyrics: '[00:01.00]x' })]).lyrics, { kind: 'plain', text: 'x' });
  assert.deepEqual(choose([rec({ duration: 260, plainLyrics: 'x\n\ny' })]).lyrics, { kind: 'plain', text: 'x\n\ny' });
  assert.deepEqual(choose([rec({ artistName: 'Someone Else', duration: 260, plainLyrics: 'wrong song' })]).lyrics, { kind: 'none' });
  assert.deepEqual(choose([rec({ plainLyrics: 'मेरी चाय' })]).lyrics, { kind: 'plain', text: 'Meri chai', native: 'मेरी चाय' });
});

test('instrumentals and misses are told apart, and words beat an instrumental', () => {
  assert.deepEqual(choose([rec({ instrumental: true })]).lyrics, { kind: 'instrumental' });
  assert.deepEqual(choose([]).lyrics, { kind: 'none' });
  assert.equal(choose([rec({ instrumental: true }), rec({ syncedLyrics: lrc(HINGLISH) })]).lyrics.kind, 'synced');
});

const TIMED = ['one', 'two', 'three', 'four'];
const file = (shift: number) => `version: '1.0'\nlines:\n${TIMED.map((w, i) => `- text: ${w}\n  start_ms: ${(i * 3 + 1 + shift) * 1000}\n  words:\n  - text: ${w}\n    start_ms: ${(i * 3 + 1 + shift) * 1000}\n`).join('')}`;
const plainLrc = '[00:01.00]one\n[00:04.00]two\n[00:07.00]three\n[00:10.00]four';

test('word times are taken when they are for the same recording', () => {
  const words = (rs: LrclibRecord[]) => {
    const got = choose(rs).lyrics;
    return got.kind === 'synced' && got.lines.some((l) => l.words);
  };
  assert.equal(words([rec({ syncedLyrics: plainLrc, lyricsfile: file(0) })]), true);
  assert.equal(words([rec({ syncedLyrics: plainLrc }), rec({ duration: 202, lyricsfile: file(0.2) })]), true, 'another length, but the same moments');
  assert.equal(words([rec({ syncedLyrics: plainLrc }), rec({ duration: 202, lyricsfile: file(4) })]), false, 'another recording');
  assert.equal(words([rec({ duration: 230, lyricsfile: file(0) })]), false, 'another length altogether');
  assert.equal(words([rec({ syncedLyrics: plainLrc, lyricsfile: 'version: nonsense' })]), false);
});

test('word times that make no sense are dropped, and the lines kept', () => {
  const got = choose([rec({ lyricsfile: file(0).replace('    start_ms: 4000', '    start_ms: 90000') })]).lyrics;
  assert.ok(got.kind === 'synced');
  assert.deepEqual(got.lines.map((l) => !!l.words), [true, false, true, true]);
});
