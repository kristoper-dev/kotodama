// Café, at the table: ask for the bill, and say the words after eating. Then you both walk back out.
// All Japanese here is AI-written and not yet checked by a fluent speaker.
import { line, eachPart, EVERYONE_SAYS } from './conversation.js';
import { listen } from './listen.js';
import { TOTALS, totalOf, yen } from './cafe-menu.js';

const SAY = { yes: 'はい！', bye: 'ありがとうございました！', comeBack: 'またどうぞ！', glad: 'ありがとうございます！' };
const ANSWER = { bill: 'お会計をお願いします。', bye: 'ごちそうさまでした。' };
const price = (amount) => `${yen(amount).voice}です。`;

function respondTo(part, talk) {
  if (!talk.has('bill') && part.has('bill', 'howMuch') && part.only('bill', 'howMuch', 'please', 'ka', 'number')) {
    const amount = totalOf(talk.memory.ordered ?? ['coffee']), { jp, romaji } = yen(amount);
    return { done: ['bill'], reply: line(`はい！ ${jp}です。`, `hai! ${romaji} desu.`, `Yes! That is ${amount} yen.`, [SAY.yes, price(amount)]) };
  }
  if (part.has('feast') && part.only('feast', 'thanks', 'tasty')) {
    if (!talk.has('bill')) return { ok: false, note: 'That is what you say as you leave. First ask for the bill: おかいけい (o-kaikei).' };
    return { done: ['bye'], going: 'out', reply: line('ありがとう ございました！ またどうぞ！', 'arigatou gozaimashita! mata douzo!', 'Thank you! Come again!', [SAY.bye, SAY.comeBack]) };
  }
  // A first bit of small talk. More of it can come at a higher level: see level.js.
  if (part.has('tasty') && part.only('tasty')) return { reply: line('ありがとう ございます！', 'arigatou gozaimasu!', 'Thank you!', [SAY.glad]), note: 'You said it was delicious, and that made them happy.' };
  if (part.has('thanks') && part.only('thanks')) return { ok: false, note: talk.has('bill') ? 'After a meal, say ごちそうさまでした (gochisousama deshita).' : 'They heard your thank-you. Now ask for the bill.' };
  return null;
}

export const pay = {
  id: 'pay', person: 'cafe-person', place: 'cafe', title: 'Pay and leave', finished: 'You paid and said goodbye in Japanese!',
  ability: { can: 'I can ask for the bill', english: 'And say the right words after a meal', did: 'you paid at the café' },
  opening: line('はい！', 'hai!', 'Yes?', [SAY.yes]),
  steps: {
    bill: { name: 'Bill', goal: 'Ask for the bill (o-kaikei).', hint: line('おかいけいを おねがいします。', 'o-kaikei o onegai shimasu', 'The bill, please', [ANSWER.bill]) },
    bye: { name: 'Goodbye', goal: 'After a meal, say gochisousama deshita.', hint: line('ごちそうさまでした。', 'gochisousama deshita', 'Said after eating, like “thank you for the meal”', [ANSWER.bye]) },
  },
  says: { cafe: [...EVERYONE_SAYS, ...Object.values(SAY), ...TOTALS.map(price)], answers: Object.values(ANSWER) },
  respond: (text, talk) => eachPart(listen(text), talk, respondTo),
};
