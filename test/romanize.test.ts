import assert from 'node:assert/strict';
import { test } from 'node:test';
import { romanize, romanizeAll } from '../src/shared/romanize.ts';

const reads = (words: Record<string, string>) => {
  for (const [from, to] of Object.entries(words)) assert.equal(romanize(from), to, from);
};

test('Hindi reads the way people type it, without the vowels nobody says', () => {
  reads({
    'तुम ही हो': 'Tum hi ho',
    ज़िंदगी: 'Zindagi',
    प्यार: 'Pyaar',
    दूर: 'Door',
    नहीं: 'Nahin',
    'मैं हूँ': 'Main hoon',
    धड़कन: 'Dhadkan',
    समझना: 'Samajhna',
    मोहब्बत: 'Mohabbat',
    आसमान: 'Aasmaan',
    मित्र: 'Mitra',
    दर्द: 'Dard',
    इश्क़: 'Ishq',
    अच्छा: 'Achha',
    ज्ञान: 'Gyaan',
    में: 'Mein',
    गई: 'Gai',
    हुई: 'Hui',
  });
});

test('Bengali has its own vowels and consonants', () => {
  reads({ 'আমার সোনার বাংলা': 'Amar sonar bangla', যদি: 'Jodi', জীবন: 'Jibon', একটা: 'Ekta', বাড়ি: 'Bari', মন: 'Mon', 'আমি তোমায়': 'Ami tomay', হঠাৎ: 'Hothat' });
});

test('Punjabi doubles with an addak and closes with a tippi', () => {
  reads({ ਮੁੰਡਾ: 'Munda', ਦਿਲ: 'Dil', ਕੁੜੀ: 'Kudi', ਪੱਕਾ: 'Pakka' });
});

test('southern scripts keep every vowel, and Tamil letters change with their place', () => {
  reads({ காதல்: 'Kaadhal', அன்பே: 'Anbe', நெஞ்சு: 'Nenju', கண்கள்: 'Kangal', தமிழ்: 'Thamizh', నువ్వు: 'Nuvvu', ప్రేమ: 'Prema', ಪ್ರೀತಿ: 'Preeti', പ്രേമം: 'Premam', അവൾ: 'Aval' });
});

test('Korean follows the sound changes between syllables', () => {
  reads({ 사랑해: 'Saranghae', 안녕하세요: 'Annyeonghaseyo', 좋아: 'Joa', 한국말: 'Hangungmal', 감사합니다: 'Gamsahamnida', 없어: 'Eopseo', 신라: 'Silla', 축하해: 'Chukahae' });
});

test('kana, Cyrillic and Greek', () => {
  reads({ ありがとう: 'Arigatou', きゃっと: 'Kyatto', マッチャ: 'Matcha', ラーメン: 'Raamen', 'Привет, мир': 'Privet, mir', Любовь: 'Lyubov', 'αγάπη μου': 'Agapi mu' });
});

test('Latin lines are left alone and mixed ones keep their Latin part', () => {
  assert.equal(romanize('Hello there'), null);
  assert.equal(romanize('Café olé'), null);
  assert.equal(romanize('Hello दुनिया, बोलो।'), 'Hello duniya, bolo.');
});

test('scripts it cannot sound out are refused, not guessed', () => {
  assert.equal(romanize('君の名は'), null);
  assert.equal(romanize('حبيبي'), null);
});

test('a song is romanised whole or not at all', () => {
  assert.equal(romanizeAll(['All', 'in', 'English']), null);
  assert.deepEqual(romanizeAll(['दिल', '', 'Hey']), ['Dil', null, null]);
  assert.equal(romanizeAll(['ありがとう', '君の名は', '夜の空']), null, 'mostly kanji');
});
