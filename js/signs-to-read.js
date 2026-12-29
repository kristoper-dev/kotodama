// What each sign says, how it sounds, and how an answer is checked. Pure text, no page code.
// The Japanese here is AI-written. Its check status is in docs/ROADMAP.md.
// `sounds` splits the word into pieces for the hints. `also` lists other spellings voice input may write.
import { plain } from './japanese.js';

const KISSA = {
  sounds: [['喫', 'kis'], ['茶', 'sa']], romaji: 'kissa', also: ['喫茶'],
  english: 'Café', note: 'An old-style coffee shop. Hold the "s" for an extra beat: kis-sa.',
};

export const SIGNS = {
  'cafe-front': [KISSA, {
    sounds: [['よ', 'yo'], ['り', 'ri'], ['み', 'mi'], ['ち', 'chi'], ['灯', 'tō']], romaji: 'yorimichitō', also: ['寄り道灯', '寄り道等', '寄り道塔', '寄り道島'],
    english: 'Stop-by Light', note: 'A made-up café name. よりみち (yorimichi) means stopping off somewhere on your way.',
  }],
  'cafe-hanging': [KISSA],
  'cafe-menu': [{
    sounds: [['コ', 'ko'], ['ー', 'o'], ['ヒ', 'hi'], ['ー', 'i']], romaji: 'kōhī', also: ['珈琲'],
    english: 'Coffee', note: 'The line ー makes the sound before it longer.',
  }, {
    sounds: [['ケ', 'ke'], ['ー', 'e'], ['キ', 'ki']], romaji: 'kēki', also: [],
    english: 'Cake', note: 'Many words borrowed from English are written in katakana, like this one.',
  }],
  'store-front': [{
    sounds: [['ツ', 'tsu'], ['キ', 'ki'], ['ノ', 'no'], ['ワ', 'wa'], ['マ', 'ma'], ['ー', 'a'], ['ト', 'to']], romaji: 'tsukinowamāto', also: ['月の輪マート', '月のわマート'],
    english: 'Moon Ring Mart', note: 'A made-up store name. マート (māto) is "mart".',
  }],
  'shrine-gate': [{
    sounds: [['こ', 'ko'], ['と', 'to'], ['の', 'no'], ['は', 'ha']], romaji: 'kotonoha', also: ['言の葉', 'ことの葉', '琴の葉'],
    english: 'Words', note: 'A made-up shrine name, from a poetic word for "words".',
  }, {
    sounds: [['神', 'jin'], ['社', 'ja']], romaji: 'jinja', also: ['神社'],
    english: 'Shrine', note: 'You see this after the name of many shrines.',
  }],
  'road-stop': [{
    sounds: [['止', 'to'], ['ま', 'ma'], ['れ', 're']], romaji: 'tomare', also: ['止まれ', '泊まれ', '停まれ'],
    english: 'Stop', note: 'Painted on roads and written on stop signs.',
  }],
};

export const written = (word) => word.sounds.map(([kana]) => kana).join('');

// `guesses` is what was typed, or what voice input thinks it heard, best first.
export function readsRight(word, guesses) {
  return [guesses].flat().some((guess) => {
    const text = guess.normalize('NFKC').replace(/[\s。、.,!?！？]/g, '');
    return plain(text) === plain(word.romaji) || word.also.some((spelling) => text.includes(spelling));
  });
}
