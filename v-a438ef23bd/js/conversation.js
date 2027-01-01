// Runs any quest: which step you are on, what was understood, and what to say when it was not.
// Each quest is described in its own quest-*.js file, and all of them are listed in quests.js. No drawing or page code.
//
// A quest has: id, person, title, finished (shown at the end), ability (for the "What I can do" list), opening (a line),
//   steps { id: { name, goal, hint } }, says (recordings, by voice file), respond, and sometimes:
//   place (where it happens, if not on the street), table (what is on the table at first), menu (dishes to list while ordering),
//   role (see quests.js), variants (different ways it can go, one is picked and becomes talk.facts), opening or goal as a function of the talk,
//   hint(talk, { typed, lastName }) for a hint that depends on the talk, held (what the person holds at first), fix (see redo).
// respond(text, talk) returns null when it makes no sense, or:
//   done   steps this finishes            facts  things to remember, merged into talk.facts
//   reply  a line, or a function run after `done` and `facts` are in place
//   note   a tip in English               held   what the person holds now, see world/things.js
//   going  'in', 'out' or 'away': where the player walks next, see visit.js
//   table  what is on the café table now  memory  facts for the next talk of this visit
//   ok     false when it does not help    sure   with ok false: it was clear but wrong, so do not try the next voice guess
import { asksAgain } from './listen.js';
import { ENGLISH } from './japanese.js';
import { FIRST_LEVEL, suits } from './level.js';

// `say` is what the voice says: the names of recordings in voice/, played one after another.
// They use kanji and no spaces, because the recording tool reads that more clearly.
export const line = (jp, romaji, english, say = []) => ({ jp, romaji, english, say: say.filter(Boolean) });

const SORRY = 'えっと…すみません、もう一度お願いします。', HM = 'ん？もう一度、いいですか？', JAPANESE = '日本語でお願いします！';
const CONFUSED = [
  line('えっと… すみません、もういちど おねがいします。', 'etto... sumimasen, mou ichido onegai shimasu.', 'Um... sorry, once more please.', [SORRY]),
  line('ん？ もういちど いいですか。', 'n? mou ichido ii desu ka.', 'Hm? Could you say that again?', [HM]),
];
const IN_JAPANESE = line('にほんごで おねがいします！', 'nihongo de onegai shimasu!', 'In Japanese, please!', [JAPANESE]);
export const EVERYONE_SAYS = [SORRY, HM, JAPANESE];

// "Thank you" ends most quests.
export const THANKS = { say: 'ありがとうございます。', hint: line('ありがとうございます。', 'arigatou gozaimasu', 'Thank you', ['ありがとうございます。']) };

// `memory` is shared by the talks of one visit, such as what was ordered. `pick` chooses one of the quest's variants.
export function createConversation(quest, { level = FIRST_LEVEL, memory = {}, pick = (list) => list[0] } = {}) {
  const order = Object.keys(quest.steps).filter((id) => suits(quest.steps[id], level));
  const done = new Set();
  let facts = { ...(quest.variants && pick(quest.variants)) }, misses = 0, last = null, held = quest.held ?? null, table = quest.table ?? null, going = null;

  const talk = {
    get step() { return order.find((s) => !done.has(s)) ?? 'done'; },
    get facts() { return facts; },
    get opening() { return opening; }, level, memory,
    has: (id) => done.has(id),
  };
  const opening = last = typeof quest.opening === 'function' ? quest.opening(talk) : quest.opening;

  function settle(heard, outcome) {
    const understood = outcome.ok !== false;
    if (understood) misses = 0; else misses++;
    for (const id of outcome.done ?? []) done.add(id);
    facts = { ...facts, ...outcome.facts };
    if (outcome.held !== undefined) held = outcome.held;
    if (outcome.table) table = outcome.table;
    if (outcome.going) going = outcome.going;
    Object.assign(memory, outcome.memory);
    let reply = outcome.reply;
    if (reply) last = reply = typeof reply === 'function' ? reply() : reply; // `last` is what they repeat when asked
    else reply = ENGLISH.test(heard.replace(/’/g, "'")) ? IN_JAPANESE : CONFUSED[(misses - 1) % CONFUSED.length];
    return { understood, heard, reply, note: reply === IN_JAPANESE ? '' : outcome.note ?? '' };
  }

  return {
    quest, opening,
    get goal() { const { goal } = quest.steps[talk.step]; return typeof goal === 'function' ? goal(talk) : goal; },
    get step() { return talk.step; },
    get misses() { return misses; },
    get facts() { return facts; },
    get held() { return held; },
    get table() { return table; },
    get going() { return going; },
    steps: order, // the ones for this level
    level,
    get finished() { return order.filter((s) => done.has(s)); },
    hint: (known = {}) => quest.hint?.(talk, known) ?? quest.steps[talk.step].hint,

    // `guesses` is what the player typed, or the browser's best guesses at what they said.
    // Uses the first guess that makes sense, and says which one that was.
    hear(guesses) {
      const list = [guesses].flat().map((g) => g.trim()).filter(Boolean);
      const first = list[0] ?? '';
      if (asksAgain(first)) return { understood: true, heard: first, reply: last, note: 'They said it again. You can ask for this any time.' };
      let fallback = null;
      for (const heard of list) {
        const outcome = quest.respond(heard, talk);
        if (outcome && (outcome.ok !== false || outcome.sure)) return settle(heard, outcome);
        if (heard === first) fallback = outcome;
      }
      return settle(first, { ...fallback, ok: false });
    },

    // For when something was heard wrongly, such as a name.
    redo() {
      for (const id of quest.fix.steps) done.delete(id);
      facts = {};
      last = quest.fix.reply;
      return last;
    },
  };
}

// For quests that look at one part of a sentence at a time: "Excuse me, tea please. Thank you."
// Joins what the parts achieve. The person answers the last part that helped.
export function eachPart(parts, talk, respondTo) {
  let result = null;
  const done = [];
  for (const part of parts) {
    const outcome = respondTo(part, { ...talk, step: talk.step, facts: { ...talk.facts, ...result?.facts }, memory: { ...talk.memory, ...result?.memory }, has: (id) => talk.has(id) || done.includes(id) });
    if (!outcome) continue;
    if (outcome.ok === false && result) { if (outcome.sure) return outcome; continue; }
    done.push(...(outcome.done ?? []));
    const both = result?.ok === false ? outcome : { ...result, ...outcome, facts: { ...result?.facts, ...outcome.facts } };
    result = { ...both, done: [...done], note: [result?.ok === false ? '' : result?.note, outcome.note].filter(Boolean).join(' ') };
  }
  return result;
}
