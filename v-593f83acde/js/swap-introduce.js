// Swapped: the player is the café person, and someone new introduces themselves.
// All Japanese here is AI-written and not yet checked by a fluent speaker.
import { plain, toRomaji } from './japanese.js';
import { line } from './conversation.js';
import { understand } from './quest-introduce.js';
import { NAMES } from './spoken-names.js';
import { EVENING, SAY, THANK_YOU, customerSays, joined, no, oops, tip } from './customer.js';

const VISITORS = ['Leo', 'Tom', 'Mark', 'Ben']; // men's names, to fit the voice
const MINE = { meet: 'はじめまして！', name: 'お名前は？', likewise: 'こちらこそ、よろしくお願いします！' };
const MEET = line('はじめまして。', 'hajimemashite.', 'Nice to meet you.', ['はじめまして。']);
const kanaOf = (visitor) => NAMES.find(([latin]) => latin === visitor)[1];
const romaji = (visitor) => { const r = toRomaji(kanaOf(visitor)); return r[0].toUpperCase() + r.slice(1); };
const iAm = (visitor) => line(`${kanaOf(visitor)}です。`, `${romaji(visitor)} desu.`, `I’m ${visitor}.`, [`${kanaOf(visitor)}です。`]);
const nice = joined(line('はい！', 'hai!', 'Yes!', [SAY.yes]), line('よろしく おねがいします。', 'yoroshiku onegai shimasu.', 'Good to meet you.', ['よろしくお願いします。']));

const ASKS_NAME = /namae(wa|ha|o|wo)?(((何|nan|nani)(desu|to).*)|(教e|oshie|kika|聞ka|ukaga).*|$)/;
// "Leo-san, right?" Returns the name that was said, in the plain spelling, and whether さん was there.
const AFTER = '(?:desu)?(?:ka)?(?:ne|yo)?(?:(?:kochirakoso|dozo|hajimemashite|yoroshiku).*)?$';
function nameIn(text) {
  for (const part of text.split(/[。、,.!！?？\n…]+/).map(plain).filter(Boolean)) {
    const said = part.replace(/^(hai|a|e|eto|ja)(?=.{3})/, (word) => (word === 'hai' ? '' : word));
    for (const [latin, kana] of NAMES) {
      for (const name of [plain(kana), plain(latin)]) {
        const found = said.match(new RegExp(`^(?:a|e|eto|ja)?${name}(san|sama|kun)?${AFTER}`));
        if (found) return { visitor: latin, polite: Boolean(found[1]) };
      }
    }
    const other = said.match(new RegExp(`^(.+?)(?:san|sama)${AFTER}`));
    if (other) return { visitor: other[1], polite: true };
  }
  return null;
}

function respond(text, talk) {
  const { visitor } = talk.facts, sounds = plain(text), { greet, close, thanks } = understand(text);
  const done = [];
  const asks = ASKS_NAME.test(sounds) && !/watashi|boku/.test(sounds);
  if (greet && !talk.has('greet')) done.push('greet');
  if (asks) {
    if (!talk.has('ask')) done.push('ask');
    return { done, reply: () => (talk.step === 'greet' ? joined(MEET, iAm(visitor)) : iAm(visitor)) };
  }
  if (talk.has('ask') && !talk.has('name')) {
    const said = nameIn(text);
    if (said && said.visitor !== visitor) return oops(no(iAm(visitor)), 'That was not the name. Listen again, then say it with さん (san).');
    if (said) {
      if (close) return { done: ['greet', 'name', 'close'], reply: joined(nice, THANK_YOU) };
      return { done: [...done, 'name'], reply: nice, note: said.polite ? '' : 'Understood! Add さん (san) to someone else’s name. It is polite.' };
    }
  }
  if (done.length) return { done, reply: () => (talk.step === 'ask' ? MEET : talk.step === 'name' ? iAm(visitor) : nice) };
  if (close && talk.has('name')) return { done: ['close'], reply: THANK_YOU };
  if (close) return tip('That is how you finish. There is something to say before it.');
  if (greet) return tip('You have already greeted them. Try the next part.');
  if (thanks) return tip('They heard your thank-you. Try the goal below.');
  return null;
}

export const swapIntroduce = {
  id: 'swap-introduce', role: 'staff', person: 'cafe-person', title: 'Meet someone new', finished: 'You met someone new in Japanese!',
  ability: { can: 'I can ask someone’s name', english: 'And welcome someone new', did: 'you asked someone’s name' },
  variants: VISITORS.map((visitor) => ({ visitor })),
  opening: EVENING,
  steps: {
    greet: { name: 'Greet', goal: 'Someone new comes by. Greet them.', hint: line('はじめまして！', 'hajimemashite!', 'Nice to meet you (first time only)', [MINE.meet]) },
    ask: { name: 'Ask', goal: 'Ask their name (o-namae wa?).', hint: line('おなまえは？', 'o-namae wa?', 'Your name?', [MINE.name]) },
    name: { name: 'Name', goal: 'Check the name you heard. Add san to it.', hint: null },
    close: { name: 'Finish', goal: 'Say you are glad to meet them too.', hint: line('こちらこそ、よろしく おねがいします！', 'kochira koso, yoroshiku onegai shimasu!', 'Likewise, I look forward to knowing you!', [MINE.likewise]) },
  },
  hint({ step, facts: { visitor } }) {
    if (step !== 'name') return this.steps[step].hint;
    return line(`${kanaOf(visitor)}さんですね。`, `${romaji(visitor)}-san desu ne.`, `${visitor}, right?`, [`${kanaOf(visitor)}さんですね。`]);
  },
  says: {
    cafe: [...Object.values(MINE), ...VISITORS.map((v) => `${kanaOf(v)}さんですね。`)],
    answers: customerSays(SAY.evening, SAY.yes, SAY.no, SAY.thanks, 'はじめまして。', 'よろしくお願いします。', ...VISITORS.map((v) => `${kanaOf(v)}です。`)),
  },
  respond,
};
