// The three kanji to build, the parts they are made of, and the rules for putting a part in place. No page or 3D code.
// The Japanese here is AI-written. Its check status is in docs/ROADMAP.md. The stroke shapes are in strokes.js.
// `strokes` is how many strokes of the finished kanji belong to its left part. The rest belong to the right part.
// A word has the same shape as in signs-to-read.js, so answers are checked by readsRight there.
import { spoken } from './letters.js';

export const PARTS = {
  木: { english: 'tree' },
  人: { english: 'person' },
  日: { english: 'sun' },
  月: { english: 'moon' },
};

export const KANJI = [
  {
    kanji: '林', parts: ['木', '木'], strokes: 4, english: 'grove', idea: 'Two trees side by side make a grove.',
    fit: 'The left tree gets narrow, and its last stroke gets short, to make room.',
    word: { sounds: [['林', 'hayashi']], romaji: 'hayashi', also: ['林', '囃子'], english: 'a grove, a small group of trees' }, kana: 'はやし',
  },
  {
    kanji: '休', parts: ['人', '木'], strokes: 2, english: 'rest', idea: 'A person next to a tree is resting.',
    fit: 'On the left, 人 (person) stands up straight and looks like イ.',
    word: { sounds: [['休', 'yasu'], ['み', 'mi']], romaji: 'yasumi', also: ['休み', '休'], english: 'a rest, or a day off' }, kana: 'やすみ',
  },
  {
    kanji: '明', parts: ['日', '月'], strokes: 4, english: 'bright', idea: 'The sun and the moon together are bright.',
    fit: 'The sun gets small and narrow to make room for the moon.',
    word: { sounds: [['明', 'aka'], ['る', 'ru'], ['い', 'i']], romaji: 'akarui', also: ['明るい', '明い'], english: 'bright, light' }, kana: 'あかるい',
  },
];

export const written = ({ word }) => word.sounds.map(([text]) => text).join('');
export const KANJI_LINES = KANJI.map((item) => spoken(written(item)));

// Puts a part in place. `placed` is [left, right], each true or false. `side` is 0 for left, 1 for right,
// or null when the player only chose the part, and then it goes where it belongs.
export function place(item, placed, part, side = null) {
  if (!item.parts.includes(part)) return { ok: false, problem: 'part' };
  const free = [0, 1].filter((s) => item.parts[s] === part && !placed[s]);
  if (!free.length) return { ok: false, problem: 'used' };
  if (side !== null && !free.includes(side)) return { ok: false, problem: placed[side] ? 'full' : 'side', side: free[0] };
  const spot = side ?? free[0], now = placed.map((there, s) => there || s === spot);
  return { ok: true, side: spot, placed: now, done: now.every(Boolean) };
}

export function placeNote(item, result, part) {
  const { english } = PARTS[part], side = result.side ? 'right' : 'left';
  if (result.ok) return result.done ? '' : `✓ The ${english} fits on the ${side}. What goes next to it?`;
  if (result.problem === 'part') return `There is no ${english} in this one. Think of the meaning: ${item.english}.`;
  if (result.problem === 'used') return `One ${english} is enough here. Try another part.`;
  return `Right part, other side: the ${english} goes on the ${side}.`;
}
