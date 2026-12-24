import assert from 'node:assert/strict';
import { test } from 'node:test';
import { romanize } from '../src/shared/romanize.ts';

const reads = (words: Record<string, string>) => {
  for (const [from, to] of Object.entries(words)) assert.equal(romanize(from), to, from);
};

test('Hindi reads the way people type it, without the vowels nobody says', () => {
  reads({
    'तुम ही हो': 'Tum hi ho',
    ज़िंदगी: 'Zindagi',
    प्यार: 'Pyaar',
    दूर: 'Door',
    नहीं: 'Nahi',
    'मैं हूँ': 'Main hoon',
    धड़कन: 'Dhadkan',
    समझना: 'Samajhna',
    मोहब्बत: 'Mohabbat',
    आसमान: 'Aasmaan',
    'दीवाना ज़माना': 'Deewana zamana',
    मित्र: 'Mitra',
    दर्द: 'Dard',
    इश्क़: 'Ishq',
    अच्छा: 'Achha',
    ज्ञान: 'Gyaan',
    में: 'Mein',
    गई: 'Gayi',
    हुई: 'Hui',
  });
});

test('Hindi spells the way people do where sound alone would not', () => {
  reads({
    'आए जाए लिए': 'Aaye jaaye liye',
    'यादें बातें आँखें': 'Yaadein baatein aankhein',
    'कहना रहता पहला': 'Kehna rehta pehla',
    'शहर ज़हर महफ़िल': 'Shehar zehar mehfil',
    'हवा जवाब वादा': 'Hawa jawaab waada',
    'जीवन शिव सेवा': 'Jeevan shiv seva',
    'हम हमको हमारा': 'Hum humko hamara',
    'क्यों तो कुछ वो': 'Kyun toh kuch woh',
    'मैंने उन्होंने': 'Maine unhone',
    'दूरियाँ कहाँ चाँदनी': 'Dooriyaan kahaan chaandni',
    'करूँ रहूँ जाऊँ': 'Karoon rahoon jaaun',
    'धड़कनें नज़रें': 'Dhadkanein nazrein',
    'पूछना ज़िक्र मित्र': 'Poochna zikr mitra',
  });
});

test('dots left out of borrowed letters are read as if they were there', () => {
  reads({
    'जिंदगी नजर मंजिल': 'Zindagi nazar manzil',
    'गम गजल': 'Gham ghazal',
    'सफर माफ फिर फूल': 'Safar maaf phir phool',
    'इश्क वक्त हक': 'Ishq waqt haq',
    'क़िस्मत किस्मत क़दम करीब': 'Kismat kismat qadam kareeb',
    'साजन जन्नत': 'Saajan jannat',
  });
});

test('English words sung in Hindi go back to their own spelling', () => {
  reads({ 'बेबी पार्टी डांस': 'Baby party dance', 'लव स्टोरी': 'Love stori' });
});

test('Bengali has its own vowels and consonants', () => {
  reads({ 'আমার সোনার বাংলা': 'Amar sonar bangla', যদি: 'Jodi', জীবন: 'Jibon', একটা: 'Ekta', বাড়ি: 'Bari', মন: 'Mon', 'আমি তোমায়': 'Ami tomay', হঠাৎ: 'Hothat' });
});

test('Punjabi doubles with an addak and closes with a tippi', () => {
  reads({ ਮੁੰਡਾ: 'Munda', ਦਿਲ: 'Dil', ਕੁੜੀ: 'Kudi', ਪੱਕਾ: 'Pakka', 'ਅੱਖ ਰਹਿੰਦੀ ਸ਼ਹਿਰ': 'Akh rehndi sheher', 'ਮੈਨੂੰ ਨਹੀਂ ਹੋਇਆ': 'Mainu nahi hoya', 'ਕੀਤਾ ਜਾਂਦਾ ਆਇਆ': 'Keeta jaanda aaya' });
  reads({ 'ਚੰਨ ਕਿੰਨਾ ਘੁੰਮਦਾ': 'Chann kinna ghumda', 'ਲੱਗਦੀ ਮਿੱਤਰਾਂ': 'Lagdi mittraan', 'ਰਾਤਾਂ ਗੱਲਾਂ ਕੁੜੀਆਂ ਜਾਵਾਂ': 'Raataan gallan kudiyan jaavaan', 'ਲਿਖਿਆ ਮੁੰਡਿਆਂ ਦੁਨੀਆ': 'Likheya mundeyan duniya' });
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
