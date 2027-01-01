// Turns saved progress into things the player can do, in words. Pure text and rules, no page code.
// Progress means ability here: no points, coins or streaks.
import { SIGNS, written } from './signs-to-read.js';
import { QUESTS } from './quests.js';
import { LETTERS } from './letters.js';
import { KANJI } from './kanji.js';

export const questId = (id) => `quest:${id}`; // saved on players' devices, so never rename a quest's id
export const wordId = (word) => `word:${written(word)}`;
export const letterId = (kana) => `write:${kana}`;
export const kanjiId = (kanji) => `build:${kanji}`;
export const signId = (id) => `sign:${id}`;

// A word on two signs is one ability.
const words = new Map(Object.values(SIGNS).flat().map((word) => [wordId(word), word]));
// Quests the game no longer has. What the player could do still counts.
const EARLIER = [{ id: 'quest:drink', can: 'I can order a drink', jp: '', english: 'Politely, at a café', did: 'you ordered a drink' }];
export const ABILITIES = [
  ...QUESTS.map(({ id, ability }) => ({ id: questId(id), jp: '', ...ability })),
  ...EARLIER,
  ...[...words].map(([id, word]) => ({ id, can: 'I can read', jp: written(word), english: word.english, did: 'you practised' })),
  ...LETTERS.map(({ kana, sound }) => ({ id: letterId(kana), can: 'I can write', jp: kana, english: `The sound "${sound}", from memory`, did: 'you wrote' })),
  ...KANJI.map(({ kanji, word, english }) => ({ id: kanjiId(kanji), can: 'I can build and say', jp: kanji, english: `"${english[0].toUpperCase()}${english.slice(1)}", as in ${word.romaji}`, did: 'you built' })),
];

const midnight = (time) => new Date(time).setHours(0, 0, 0, 0);
export function daysAgo(time, now) {
  const days = Math.round((midnight(now) - midnight(time)) / 86400000); // rounding covers clock changes
  return days <= 0 ? 'today' : days === 1 ? 'yesterday' : `${days} days ago`;
}

// What to list: things done without help at least once, and things only done with help so far.
export function whatICanDo(progress, now = Date.now()) {
  const alone = [], withHelp = [];
  for (const ability of ABILITIES) {
    const entry = progress.get(ability.id);
    if (!entry) continue;
    const { can, jp, english } = ability;
    const onceAlone = entry.lastAlone > 0;
    const detail = `${english}. Practised ${daysAgo(entry.last, now)}${onceAlone && entry.helped ? ', with help' : ''}.`;
    (onceAlone ? alone : withHelp).push({ can, jp, detail });
  }
  return { alone, withHelp };
}

// The line on the start card for someone coming back, or null for someone new.
export function welcomeBack(progress) {
  let latest = null;
  for (const ability of ABILITIES) {
    const entry = progress.get(ability.id);
    if (entry && !(latest?.last >= entry.last)) latest = { last: entry.last, ability };
  }
  return latest && { text: `Welcome back. Last time ${latest.ability.did}`, jp: latest.ability.jp };
}

export const NOTES = {
  empty: 'Nothing here yet. Talk to someone on the street, read a sign, or write a letter at the board.',
  saving: 'Kept on this device only. Clearing your browser’s data removes it. Safari may also remove it if you do not play for 7 days.',
  notSaving: 'This browser is not letting the game save, so this list is lost when you close or reload the page.',
};
