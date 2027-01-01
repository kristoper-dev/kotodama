// Café, at the door: is it open, is there a seat, then go in or walk away. Going in starts the walk in js/visit.js.
// All Japanese here is AI-written and not yet checked by a fluent speaker.
import { line, eachPart, EVERYONE_SAYS } from './conversation.js';
import { listen } from './listen.js';

const SAY = {
  evening: 'こんばんは！', open: 'はい、開いていますよ！', seat: 'はい、あります！', come: 'どうぞ、入ってください。',
  many: '何名様ですか？', one: 'お一人ですね。', way: 'こちらへどうぞ！', bye: 'はい、またどうぞ！',
};
const ANSWER = { open: '今、開いていますか？', seat: '席はありますか？', decide: 'はい、お願いします。', people: '一人です。' };

const REPLIES = {
  seat: line('はい、あいていますよ！', 'hai, aite imasu yo!', 'Yes, we are open!', [SAY.open]),
  decide: line('はい、あります！ どうぞ、はいってください。', 'hai, arimasu! douzo, haitte kudasai.', 'Yes, we have one! Please, come in.', [SAY.seat, SAY.come]),
  people: line('なんめいさま ですか？', 'nan-mei-sama desu ka?', 'How many people?', [SAY.many]),
  done: line('おひとりですね。 こちらへ どうぞ！', 'o-hitori desu ne. kochira e douzo!', 'Just one, right? This way, please!', [SAY.one, SAY.way]),
};
const GOODBYE = line('はい、またどうぞ！', 'hai, mata douzo!', 'Sure, come again!', [SAY.bye]);

function respondTo(part, now, talk) {
  const go = (...done) => ({ done, reply: () => REPLIES[talk.step], ...((now.has('decide') || done.includes('decide')) && done.includes('people') ? { going: 'in' } : {}) });
  if (part.has('open', 'have') && part.has('seat') && part.only('open', 'have', 'seat', 'ka', 'now', 'one', 'want', 'number') && !now.has('seat')) return go('open', 'seat');
  if (part.has('open') && part.only('open', 'ka', 'now', 'place') && !now.has('open')) return go('open');

  if (now.has('seat') && !now.has('decide')) {
    if (part.has('later', 'no', 'refuse', 'bye') && part.only('later', 'refuse', 'bye', 'thanks')) return { done: ['decide', 'people'], going: 'away', reply: GOODBYE, sure: true };
    if (part.has('one') && part.only('one')) return go('decide', 'people');
    if (part.has('yes', 'please', 'enter') && part.only('please', 'enter', 'thanks', 'ka')) return go('decide');
  }
  if (now.has('decide') && !now.has('people')) {
    if (part.has('one') && part.only('one', 'number')) return go('people');
    if (part.has('two')) return { ok: false, note: 'Only you are here tonight. One person is ひとり (hitori).' };
  }

  if (!now.has('seat') && part.has('seat')) return { ok: false, note: 'They heard "seat". Ask if they have one: add はありますか (wa arimasu ka).' };
  if (part.has('greet') && part.only() && !now.has('open')) return { reply: talk.opening, note: 'A nice start. Now ask if they are open.' };
  if (!now.has('seat') && part.has('later', 'bye')) return { ok: false, note: 'To walk away now, press Leave. To go on, try the goal below.' };
  return null;
}

export const door = {
  id: 'door', person: 'cafe-person', title: 'Go into the café', finished: 'Your words did that.',
  ability: { can: 'I can ask for a seat', english: 'Is it open, is there a seat, at a café door', did: 'you asked for a seat at the café' },
  opening: line('こんばんは！', 'konbanwa!', 'Good evening!', [SAY.evening]),
  steps: {
    open: { name: 'Open?', goal: 'Ask if they are open now.', hint: line('いま、あいていますか？', 'ima, aite imasu ka?', 'Are you open now?', [ANSWER.open]) },
    seat: { name: 'Seat?', goal: 'Ask if they have a seat. Seat is seki.', hint: line('せきは ありますか？', 'seki wa arimasu ka?', 'Do you have a seat?', [ANSWER.seat]) },
    decide: { name: 'Go in?', goal: 'You choose. Go in: say yes, please. Walk away: say mata kimasu (I will come again).', hint: line('はい、おねがいします。', 'hai, onegai shimasu', 'Yes, please. To walk away, say また きます (mata kimasu).', [ANSWER.decide]) },
    people: { name: 'How many', goal: 'Tell them how many people. One person is hitori.', hint: line('ひとりです。', 'hitori desu', 'One person', [ANSWER.people]) },
  },
  says: { cafe: [...EVERYONE_SAYS, ...Object.values(SAY)], answers: Object.values(ANSWER) },
  respond(text, talk) {
    const parts = listen(text);
    // "No, I'm fine, I'll come again": one refusal decides it, also after a polite はい.
    if (talk.step === 'decide' && parts.some((p) => p.has('later', 'refuse', 'bye'))) return eachPart(parts.filter((p) => p.has('later', 'refuse', 'bye')), talk, (part, now) => respondTo(part, now, talk));
    return eachPart(parts, talk, (part, now) => respondTo(part, now, talk));
  },
};
