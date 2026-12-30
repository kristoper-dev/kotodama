// Compares Japanese however it was written: kana, common kanji or romaji. Pure text, no page code.

const KANA = {};
const ROWS = {
  '': 'あいうえお', k: 'かきくけこ', s: 'さしすせそ', t: 'たちつてと', n: 'なにぬねの', h: 'はひふへほ', m: 'まみむめも',
  r: 'らりるれろ', g: 'がぎぐげご', z: 'ざじずぜぞ', d: 'だぢづでど', b: 'ばびぶべぼ', p: 'ぱぴぷぺぽ',
};
for (const [consonant, row] of Object.entries(ROWS)) [...row].forEach((kana, i) => { KANA[kana] = consonant + 'aiueo'[i]; });
Object.assign(KANA, {
  し: 'shi', ち: 'chi', つ: 'tsu', ふ: 'fu', じ: 'ji', ぢ: 'ji', づ: 'zu', や: 'ya', ゆ: 'yu', よ: 'yo',
  わ: 'wa', を: 'o', ん: 'n', ゔ: 'vu',
});
const SMALL_Y = { ゃ: 'a', ゅ: 'u', ょ: 'o' };
const SMALL_VOWEL = { ぁ: 'a', ぃ: 'i', ぅ: 'u', ぇ: 'e', ぉ: 'o' };

const toHiragana = (text) => text.replace(/[ァ-ヴ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));

// Kana become romaji. Anything else, such as kanji or a name in English letters, is left alone.
export function toRomaji(text) {
  let out = '', double = false;
  for (const c of toHiragana(text.normalize('NFKC'))) {
    let sound = KANA[c];
    if (c === 'っ') { double = true; continue; }
    if (c === 'ー') { out += out.match(/[aiueo]$/)?.[0] ?? ''; continue; }
    if (SMALL_Y[c] && /i$/.test(out)) {
      const stem = out.slice(0, -1);
      out = stem + (/(sh|ch|j)$/.test(stem) ? '' : 'y') + SMALL_Y[c];
      continue;
    }
    if (SMALL_VOWEL[c]) {
      out = (/[^aiueo][aiueo]$/.test(out) ? out.slice(0, -1) : out) + SMALL_VOWEL[c];
      continue;
    }
    if (sound && double) sound = (sound.startsWith('ch') ? 't' : sound[0]) + sound;
    double = false;
    out += sound ?? c;
  }
  return out;
}

// Kanji a browser's speech recognition is likely to write for the words in this quest.
const KANJI = [
  [/(初|始)め(まして)/g, 'はじめまして'], [/今日は/g, 'こんにちは'], [/今晩は/g, 'こんばんは'], [/お早う/g, 'おはよう'],
  [/宜しく/g, 'よろしく'], [/御?願い/g, 'ねがい'], [/致し/g, 'いたし'], [/有[り]?難う/g, 'ありがとう'],
  [/[御お]?名前/g, 'なまえ'], [/私/g, 'わたし'], [/僕/g, 'ぼく'], [/俺/g, 'おれ'], [/申し/g, 'もうし'], [/言い/g, 'いい'],
];
export const spellOut = (text) => KANJI.reduce((t, [from, to]) => t.replace(from, to), text.normalize('NFKC'));

// One plain spelling for comparing: long vowels, doubled letters and spaces no longer matter.
export function plain(text) {
  return toRomaji(spellOut(text).replace(/こんにちは/g, 'こんにちわ').replace(/こんばんは/g, 'こんばんわ'))
    .normalize('NFKD').toLowerCase().replace(/[^\p{L}]/gu, '')
    .replace(/sy([auo])/g, 'sh$1').replace(/ty([auo])/g, 'ch$1').replace(/z(y)([auo])/g, 'j$2')
    .replace(/si/g, 'shi').replace(/ti/g, 'chi').replace(/tu/g, 'tsu').replace(/zi/g, 'ji').replace(/(?<![sc])hu/g, 'fu')
    .replace(/mb/g, 'nb').replace(/ou/g, 'o').replace(/(\p{L})\1+/gu, '$1');
}

// Is `phrase` somewhere inside `text`? Longer phrases forgive a slip or two.
export function contains(text, phrase) {
  const inside = plain(text), wanted = plain(phrase);
  const slips = Math.floor(wanted.length / 6);
  let row = new Array(inside.length + 1).fill(0);
  for (let i = 1; i <= wanted.length; i++) {
    const next = [i];
    for (let j = 1; j <= inside.length; j++) {
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (wanted[i - 1] === inside[j - 1] ? 0 : 1));
    }
    row = next;
  }
  return Math.min(...row) <= slips;
}

export const sameWord = (a, b) => Math.abs(plain(a).length - plain(b).length) <= 1 && contains(a, b);

// Clearly English, so the person asks for Japanese. Checked only when nothing Japanese was understood.
export const ENGLISH = /\b(my name|i am|i'm|im|name is|nice to|meet you|hello|hi|hey|good (evening|morning|afternoon)|thanks?|thank you|please|yes|sorry|what|help|bye|goodbye|dont|don't|know|how much|where|water|tea|coffee|umbrella|station|left|right|red|blue|yellow|bag)\b/i;
