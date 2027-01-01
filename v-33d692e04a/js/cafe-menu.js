// What the café serves. `voice` is how the recordings write it. Prices are in yen, in whole hundreds.
// The Japanese is AI-written and not yet checked by a fluent speaker.
export const MENU = [
  { id: 'curry', jp: 'カレー', romaji: 'karee', english: 'curry', voice: 'カレー', price: 800 },
  { id: 'sandwich', jp: 'サンドイッチ', romaji: 'sandoicchi', english: 'sandwich', voice: 'サンドイッチ', price: 500 },
  { id: 'cake', jp: 'ケーキ', romaji: 'keeki', english: 'cake', voice: 'ケーキ', price: 400 },
  { id: 'tea', jp: 'おちゃ', romaji: 'ocha', english: 'tea', voice: 'お茶', price: 300 },
  { id: 'coffee', jp: 'コーヒー', romaji: 'koohii', english: 'coffee', voice: 'コーヒー', price: 400 },
];
export const dish = (id) => MENU.find((item) => item.id === id);
export const totalOf = (ids) => ids.reduce((sum, id) => sum + dish(id).price, 0);

// Every bill there can be, since each dish is ordered at most once.
export const TOTALS = [...new Set(MENU.reduce((sums, { price }) => [...sums, ...sums.map((sum) => sum + price)], [0]))].filter(Boolean).sort((a, b) => a - b);

const HUNDREDS = [['', ''], ['ひゃく', 'hyaku'], ['にひゃく', 'nihyaku'], ['さんびゃく', 'sanbyaku'], ['よんひゃく', 'yonhyaku'], ['ごひゃく', 'gohyaku'],
  ['ろっぴゃく', 'roppyaku'], ['ななひゃく', 'nanahyaku'], ['はっぴゃく', 'happyaku'], ['きゅうひゃく', 'kyuuhyaku']];
const THOUSANDS = [['', '', ''], ['せん', 'sen', '千'], ['にせん', 'nisen', '二千']];
const DIGITS = ['', '', '二', '三', '四', '五', '六', '七', '八', '九'];

// 1300 as { jp: 'せんさんびゃくえん', romaji: 'sen sanbyaku-en', voice: '千三百円' }
export function yen(amount) {
  const [k, kr, kv] = THOUSANDS[Math.floor(amount / 1000)], h = (amount % 1000) / 100, [j, r] = HUNDREDS[h];
  return { jp: `${k}${j}えん`, romaji: `${[kr, r].filter(Boolean).join(' ')}-en`, voice: `${kv}${h ? `${DIGITS[h]}百` : ''}円` };
}
