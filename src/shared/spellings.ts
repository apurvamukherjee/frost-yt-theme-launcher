/**
 * Words people spell by habit rather than by sound, in the letters they type songs in.
 * The rules in romanize.ts reach the rest; these are the ones they get wrong.
 */

const list = (s: string): Readonly<Record<string, string>> => Object.fromEntries(s.trim().split(/\s*,\s*|\n\s*/).filter(Boolean).map((p) => [p.slice(0, p.indexOf(' ')).normalize('NFC'), p.slice(p.indexOf(' ') + 1)]));

/** Whole words in Hindi and its neighbours. */
export const HINDI = list(`
  में mein, मैं main, मै main, मे mein, मैंने maine, मैने maine, यह yeh, ये ye, वह woh, वो woh, तो toh, नहीं nahi, नही nahi, ना na, कुछ kuch, क्यूँ kyun, क्यूं kyun, क्यों kyun, क्योंकि kyunki, क्यूँकि kyunki, क्यूंकि kyunki, यूँ yoon, यूं yoon, ऐ ae, ए ae
  माँ maa, मां maa, हाँ haan, हां haan, मन mann, धुन dhun, और aur, ओह oh, कई kai, कोई koi, भाई bhai, इंतज़ार intezaar, इन्तज़ार intezaar, इंतहा inteha, पाँव paon, पांव paon, गाँव gaon, गांव gaon, छाँव chhaon, छांव chhaon
  सावन sawan, पवन pawan, महल mahal, बहन behen, अहम aham, हम hum, हमको humko, हमें humein, हमने humne, हमसे humse, हमपे humpe, हमदम humdum, हमसफ़र humsafar, हमसफर humsafar, हमराज़ humraaz, हमराह humraah, हमनवा humnava, हमेशा hamesha, बेवफ़ा bewafa, बेवफा bewafa, बेवफ़ाई bewafai, बेवफाई bewafai, बेवजह bewajah, बेखबर bekhabar, बेख़बर bekhabar, बेकरार bekaraar, बेक़रार bekaraar, बेकसूर bekasoor, बेनकाब benaqaab, बेपरवाह beparwaah, बेशरम besharam, बेरहम beraham, अंगड़ाई angdai, तन्हाई tanhai, तनहाई tanhai, जुदाई judai, सच्चाई sachai, खुदाई khudai, लड़ाई ladai, बुराई burai, भलाई bhalai, गहराई gehrai, शहनाई shehnai, परछाई parchhai, कलाई kalai, कमाई kamai, बधाई badhai, हरजाई harjai, रुसवाई ruswai, दुहाई duhai, रिहाई rihai, मिठाई mithai, सफ़ाई safai, पढ़ाई padhai, विदाई vidai, हमारा hamara, हमारी hamari, हमारे hamare, हमला hamla, मेहंदी mehndi, मेहँदी mehndi, ॐ om, बहुत bahut, हैरान hairaan, बजाय bajaay, सिंह singh, थीं thi, चाय chai, हाय haaye, राय raay, वाह waah, आह aah
  ज्यों jyun, त्यों tyun, एहसास ehsaas, अहसास ehsaas, सोनिये soniye, रूठे roothe, शुक्रिया shukriya, साजन saajan, साजना saajna, साजनी saajni, गुजरात gujarat, साड़ी saree, आरज़ू aarzoo, ख़ुशबू khushboo, खुशबू khushboo, हसीं haseen, ज़मीं zameen, चाहिए chahiye, चाहिये chahiye, बेतहाशा betahasha, अनकही ankahi, अनकहे ankahe, दिल्ली dilli, सुबह subah, जगह jagah, वजह wajah, तरह tarah, निगाह nigaah, बेपनाह bepanaah
  तूने tune, चाहे chahe, ज़्यादा zyada, ज्यादा zyada, वाला wala, वाले wale, वाली wali, पागल pagal, ऊपर upar, नाना nana, ससुराल sasural, बाज़ार bazaar, आवाज़ awaaz, आवाज़ें awaazein, आवाज़ों awaazon, सँभल sambhal, बाँहों baahon, बाँहें baahein, सैंया saiyaan, बावरा baawra, बावरी baawri, बावरे baawre, आशिक़ी aashiqui, आशिकी aashiqui
`);

/** Whole words in Punjabi. */
export const PUNJABI = list(`
  ਨੂੰ nu, ਤੂੰ tu, ਮੈਂ main, ਵਿੱਚ vich, ਵਿਚ vich, ਨਹੀਂ nahi, ਇਹ eh, ਏਹ eh, ਉਹ oh, ਓਹ oh, ਕਿਉਂ kyun, ਕਿਓਂ kyun, ਗਿਆ gaya, ਹੋਇਆ hoya, ਕੋਈ koi, ਭਾਈ bhai, ਕਈ kai, ਨੀ ni, ਤੋਂ ton, ਹਾਂ haan, ਮਾਂ maa, ਮੇਰਾ mera, ਓਏ oye, ਜਿਹਾ jeha, ਜਿਹੀ jehi, ਜਿਹੇ jehe, ਇੱਕ ikk, ਇਕ ik, ਕਿਹਾ keha, ਰਿਹਾ reha, ਕਿਹੜਾ kehda, ਕਿਹੜੀ kehdi, ਜਿਹੜਾ jehda, ਜਿਹੜੀ jehdi, ਇਹਨਾਂ ehna, ਇਨ੍ਹਾਂ ehna, ਉਹਨਾਂ ohna, ਉਨ੍ਹਾਂ ohna, ਚ ch, ਚੋਂ chon, ਉਸਨੂੰ usnu, ਮੈਨੂੰ mainu, ਤੈਨੂੰ tainu, ਸਾਨੂੰ saanu, ਤੁਹਾਨੂੰ tuhanu, ਪਿਆਰ pyaar, ਪੰਜਾਬ punjab, ਪੰਜਾਬੀ punjabi, ਪੰਜਾਬਣ punjaban
  ਐ ae, ਏ ae, ਗਈ gayi, ਲਈ layi, ਨਹੀਓਂ nahiyo, ਨਈਂ nai, ਵੱਲ vall, ਵਾਰੀ vaari, ਵਾਰ vaar, ਜੱਗ jag, ਚੱਲ chal, ਬਿਨਾਂ bina, ਕੱਲ੍ਹ kal, ਸਭ sab, ਕੰਮ kam, ਖਿਆਲ khayaal, ਧਿਆਨ dhyaan, ਵਿਆਹ viah, ਪਿਆਸ pyaas, ਸ਼ਹਿਰ sheher, ਜਹਿਰ zeher, ਜਹਿਰੀ zehri, ਮੂੰਹ munh
`);

/** English words that Hindi and Punjabi songs sing, back in their own spelling. */
export const BORROWED = list(`
  बेबी baby, लव love, पार्टी party, डांस dance, डान्स dance, डाँस dance, फ्लोर floor, फ़्लोर floor, गर्ल girl, गर्ल्स girls, बॉय boy, बॉयज boys, हार्ट heart, नाइट night, नाईट night, टाइम time, टाईम time, लाइफ life, लाइफ़ life, सेक्सी sexy, ब्यूटीफुल beautiful, मूड mood, मूव move, बॉडी body, रॉक rock, रॉकस्टार rockstar, स्टार star, सुपर super, सुपरस्टार superstar, हॉट hot, कूल cool, फोन phone, फ़ोन phone, मोबाइल mobile, नंबर number, नम्बर number, कॉल call, मिस miss, यू you, माय my, यस yes, नो no, ओके okay, बेब babe, हनी honey, स्टाइल style, फैशन fashion, फ़ैशन fashion, टच touch, फील feel, फ़ील feel, फीलिंग feeling, चांस chance, डार्लिंग darling, स्वीटी sweety, स्वीट sweet, स्वीटहार्ट sweetheart, क्रेजी crazy, क्रेज़ी crazy, लेडी lady, लेडीज ladies, डीजे DJ, म्यूजिक music, म्यूज़िक music, बीट beat, रेडियो radio, टीवी TV, कार car, बाइक bike, लाइट light, कैमरा camera, एक्शन action, फिल्म film, फ़िल्म film, फिल्मी filmy, हीरो hero, हीरोइन heroine, सिंगल single, डबल double, रेड red, ब्लैक black, व्हाइट white, वाइट white, पिंक pink, ब्लू blue, बैंड band, ग्लास glass, वोडका vodka, व्हिस्की whisky, शॉट shot, क्लब club, सॉरी sorry, प्लीज please, प्लीज़ please, गुड good, बैड bad, मॉर्निंग morning, हैप्पी happy, बर्थडे birthday, स्कूल school, कॉलेज college, टीचर teacher, मैडम madam, मिस्टर mister, डैडी daddy, मम्मी mummy, गर्लफ्रेंड girlfriend, बॉयफ्रेंड boyfriend, फ्रेंड friend, फ्रेंड्स friends, ब्रेकअप breakup, लंदन London, पेरिस Paris, मुंबई Mumbai, बॉलीवुड Bollywood, हिप hip, हॉप hop, रैप rap, बॉस boss, सेल्फी selfie, फेसबुक Facebook, व्हाट्सएप WhatsApp, इंस्टाग्राम Instagram, हैंडसम handsome, स्मार्ट smart, लुक look, लुंगी lungi, डिस्को disco, डीजल diesel, ट्रेन train, टैक्सी taxi, होटल hotel, रोड road, हाईवे highway, लॉन्ग long, ड्राइव drive, ट्रिप trip, वीकेंड weekend, संडे Sunday, सैटरडे Saturday, फ्राइडे Friday, टू two, थ्री three, फोर four, गो go, ऑन on, लेट्स let's, बर्निंग burning, फायर fire, जंगल jungle, शर्ट shirt, जींस jeans, जीन्स jeans, सैंडल sandal, हील heel, चॉकलेट chocolate, कॉफी coffee, रोमांस romance, रोमांटिक romantic, किस्स kiss, मैजिक magic, ड्रीम dream, एंजल angel, एंजेल angel, क्वीन queen, किंग king, प्रिंस prince, ब्रेक break, मशीन machine, इंजन engine, सिग्नल signal, करंट current, शॉक shock, पावर power, टेंशन tension, फिक्स fix, फुल full, नॉन non, स्टॉप stop, वाइफ wife, बेस्ट best, फर्स्ट first, लास्ट last, क्लास class, स्लो slow, फास्ट fast, ओनली only, गुडबाय goodbye, हैलो hello, हेलो hello, बाय bye, वाओ wow, वॉव wow
  ਬੇਬੀ baby, ਲਵ love, ਪਾਰਟੀ party, ਡਾਂਸ dance, ਫੋਨ phone, ਫ਼ੋਨ phone, ਕਾਲ call, ਟਾਈਮ time, ਲਾਈਫ life, ਗਰਲ girl, ਬਲੈਕ black, ਰੈੱਡ red, ਵੈਲੀ velly, ਕਾਰ car, ਜੀਪ jeep, ਬ੍ਰਾਂਡ brand, ਸਟਾਈਲ style, ਫੈਸ਼ਨ fashion, ਨੰਬਰ number, ਸੂਟ suit, ਲੱਕ luck, ਗੁੱਚੀ Gucci, ਡਾਲਰ dollar
`);

/**
 * Persian and Arabic words whose z, kh or gh is often typed without its dot. A word that begins with one of these
 * is read as if it had it.
 */
const DOTLESS = `
  जिंदग ज़िंदग, जिन्दग ज़िंदग, जिंदा ज़िंदा, जिन्दा ज़िंदा, नजर नज़र, नजार नज़ार, जरा ज़रा, जमान ज़मान, जमीं ज़मीं, जमीन ज़मीन, मजा मज़ा, मजे मज़े, आवाज आवाज़, रोज रोज़, चीज चीज़, मंजिल मंज़िल, मन्जिल मंज़िल, अजीज अज़ीज़, गजल ग़ज़ल, गम ग़म, गैर ग़ैर, गलत ग़लत, इजाजत इजाज़त, जहर ज़हर, दरवाज दरवाज़, बाजार बाज़ार, हजार हज़ार, तेज तेज़, साज साज़, अंदाज अंदाज़, अन्दाज अंदाज़, आजाद आज़ाद, आजमा आज़मा, जुबा ज़ुबा, जुबाँ ज़ुबाँ, जबां ज़बां, जुल्फ ज़ुल्फ़, जुल्म ज़ुल्म, जोर ज़ोर, मिजाज मिज़ाज, नाराज नाराज़, नाज नाज़, नमाज नमाज़, परवाज परवाज़, गुजर गुज़र, गुजार गुज़ार, जंजीर ज़ंजीर, जख्म ज़ख़्म, ज़ख्म ज़ख़्म, जरूर ज़रूर, जिद ज़िद, इज्जत इज़्ज़त, हमराज हमराज़, राजदार राज़दार, कागज काग़ज़, काजी क़ाज़ी, जाहिर ज़ाहिर, जालिम ज़ालिम, जिक्र ज़िक्र, आरजू आरज़ू, मर्जी मर्ज़ी, इंतजार इंतज़ार, इन्तजार इंतज़ार, लफ्ज लफ़्ज़, अल्फाज अल्फ़ाज़, महफूज महफ़ूज़, मजहब मज़हब, जायक ज़ायक, बाजी बाज़ी, तूफाँ तूफ़ाँ, सब्जी सब्ज़ी, फिजा फ़िज़ा, गाजी ग़ाज़ी
`;
const REDOTTED = list(DOTLESS);
const REDOTS = new RegExp(`^(?:${Object.keys(REDOTTED).sort((a, b) => b.length - a.length).join('|')})`);

/** `word`, in NFC, with the dots its writer left out. */
export const redot = (word: string): string => word.replace(REDOTS, (m) => REDOTTED[m]);

/** Words that keep their q even when it's typed without its dot. */
export const KEEPS_Q = /^(?:इश्क$|वक्त|हक$|हकीक|हकदार|आशिक|माशूक|मशूक|कयामत|कत्ल|कातिल|फ़?र्क$|कुर्बान|कबूल|तकदीर|मुकद्दर)/;
/** And ones typed with a k even when it's there. */
export const LOSES_Q = /^(?:बाक़ी|क़िस्मत|क़सम|क़ाबू|शौक़|यक़ीन)/;

/** Native words that really do begin with a breathy p. Elsewhere, फ without its dot is typed f: "safar", "kaafi". */
export const BREATHY_P = /^(?:फिर|फूल|फल|फ[ंँ]?स|फूट|फू[ंँ]?क|फे[ंँ]?क|फैल|फट|फाड़|फिस|फीक|फुल|फेर|फोड़|फड़|फु[ंँ]?स)/;
