// Prices in Japanese, however they were written: 1,100円, 千百円, せんひゃくえん or sen hyaku en. Pure text, no page code.
// The Japanese is AI-written. Its check status is in docs/ROADMAP.md.
import { plain } from './japanese.js';

const TENS = ['', 'じゅう', 'にじゅう', 'さんじゅう', 'よんじゅう', 'ごじゅう', 'ろくじゅう', 'ななじゅう', 'はちじゅう', 'きゅうじゅう'];
const HUNDREDS = ['', 'ひゃく', 'にひゃく', 'さんびゃく', 'よんひゃく', 'ごひゃく', 'ろっぴゃく', 'ななひゃく', 'はっぴゃく', 'きゅうひゃく'];
const THOUSANDS = ['', 'せん', 'にせん', 'さんぜん', 'よんせん', 'ごせん', 'ろくせん', 'ななせん'];
const TOP = 8000; // 8000 is hassen, which sounds like the end of "o-kaikei wa sen..." (the bill is 1000...) once doubled letters are ignored
const isPrice = (n) => n >= 10 && n < TOP && n % 10 === 0;
const kana = (n) => THOUSANDS[Math.floor(n / 1000)] + HUNDREDS[Math.floor(n / 100) % 10] + TENS[Math.floor(n / 10) % 10];

const DIGIT = '一二三四五六七八九', UNIT = { 十: 10, 百: 100, 千: 1000 };
function fromKanji(text) {
  let total = 0, digit = 0;
  for (const c of text) {
    if (UNIT[c]) { total += (digit || 1) * UNIT[c]; digit = 0; } else digit = DIGIT.indexOf(c) + 1;
  }
  return total + digit;
}

// Digits and kanji numbers become kana. Small numbers without 円, such as 1人, are left alone.
export function spellPrices(text) {
  const spell = (all, n, unit) => (isPrice(n) && (unit || n >= 100) ? `${kana(n)}えん` : all);
  return text.normalize('NFKC')
    .replace(/¥?\s*(\d{1,3}(?:,\d{3})+|\d+)(\s*(?:円|えん|yen|en\b))?/gi, (all, n, unit) => spell(all, Number(n.replaceAll(',', '')), unit))
    .replace(/([一二三四五六七八九]?[十百千][一二三四五六七八九十百千]*)(\s*(?:円|えん))?/g, (all, n, unit) => spell(all, fromKanji(n), unit));
}

let sounds = null, longest = 0; // sound: price, made the first time it is needed
function prepare() {
  sounds = new Map();
  for (let n = 10; n < TOP; n += 10) {
    sounds.set(plain(`${kana(n)}えん`), n);
    if (n >= 100 && n !== 1000) sounds.set(plain(kana(n)), n); // "sen" alone is also the end of "arimasen"
  }
  longest = Math.max(...[...sounds.keys()].map((sound) => sound.length));
}

// Every price that can be read at this place in a plain spelling, as [price, letters].
export function pricesAt(text, i) {
  if (!sounds) prepare();
  const found = [];
  for (let n = 3; n <= longest && i + n <= text.length; n++) {
    const price = sounds.get(text.slice(i, i + n));
    if (price) found.push([price, n]);
  }
  return found;
}
