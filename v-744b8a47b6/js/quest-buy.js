// Store: ask the price of a rice ball, buy it, and answer the question about a bag.
// All Japanese here is AI-written and not yet checked by a fluent speaker.
import { line, eachPart, EVERYONE_SAYS } from './conversation.js';
import { listen } from './listen.js';

const SAY = {
  welcome: 'いらっしゃいませ！', offer: 'おにぎりはいかがですか？', price: '百五十円です。', yes: 'はい、おにぎりですね！', bag: '袋はいりますか？',
  here: 'はい、どうぞ。', bye: 'ありがとうございました！',
};
const ANSWER = { price: 'いくらですか？', buy: 'これをください。', bag: 'はい、お願いします。' };

// What comes next depends on whether they have asked the price and said they want it, in either order.
function reply(talk) {
  const bought = talk.has('buy');
  if (talk.step === 'price') return line('はい、おにぎりですね！', 'hai, onigiri desu ne!', 'Yes, a rice ball!', [SAY.yes]);
  if (!bought) return line('ひゃくごじゅうえん です。', 'hyaku-gojuu-en desu.', 'It is 150 yen.', [SAY.price]);
  return line('ひゃくごじゅうえん です。 ふくろは いりますか？', 'hyaku-gojuu-en desu. fukuro wa irimasu ka?', 'That is 150 yen. Do you need a bag?', [SAY.price, SAY.bag]);
}
const goodbye = (bag) => line(`${bag ? 'はい、どうぞ。 ' : ''}ありがとう ございました！`, `${bag ? 'hai, douzo. ' : ''}arigatou gozaimashita!`, `${bag ? 'Here you are. ' : ''}Thank you very much!`, [bag && SAY.here, SAY.bye]);

// "I'm fine" means no, even after a polite はい. So the whole answer is looked at together.
function aboutBag(parts) {
  if (!parts.every((p) => p.only('bag', 'please', 'have', 'refuse', 'thanks', 'want'))) return null;
  const no = parts.some((p) => p.has('no', 'refuse')), yes = parts.some((p) => p.has('yes', 'please', 'want'));
  if (!no && !yes) return null;
  return { done: ['bag'], held: no ? 'onigiri' : 'bag', reply: goodbye(!no), note: no ? 'No bag, then.' : '' };
}

// `now` includes the earlier parts of this sentence. `talk` is up to date when the reply is made.
function respondTo(part, now, talk) {
  const answer = (step, note = '') => ({ done: [step], reply: () => reply(talk), note });
  if (part.has('howMuch') && part.only('howMuch', 'this', 'onigiri', 'ka', 'number')) return answer('price');
  if (now.has('buy') && now.has('price')) return null;
  if (part.has('this', 'onigiri', 'please', 'want') && part.only('this', 'onigiri', 'please', 'want', 'number')) {
    const asks = part.has('please', 'want');
    if (!asks && !now.has('price')) return { ok: false, note: 'They see what you mean. Ask how much it is: いくらですか (ikura desu ka).' };
    const tip = asks ? '' : 'Understood! Adding をください (o kudasai) makes it a polite request.';
    return answer('buy', now.has('price') ? tip : 'They are happy to sell it. Before you pay, ask how much it is.');
  }
  if (part.has('please')) return { ok: false, note: 'That asks for something else. For the rice ball, say これ (kore, this) or おにぎり (onigiri).' };
  if (part.has('thanks') && part.only('thanks')) return { ok: false, note: 'They heard your thank-you, but you have not bought it yet.' };
  return null;
}

export const buy = {
  id: 'buy', person: 'store-person', title: 'Buy a rice ball', finished: 'You asked the price and bought it in Japanese! It is yours to carry.',
  ability: { can: 'I can buy something', english: 'Ask the price and pay, at a store', did: 'you bought something' },
  held: 'onigiri',
  opening: line('いらっしゃいませ！ おにぎりは いかがですか？', 'irasshaimase! onigiri wa ikaga desu ka?', 'Welcome! How about a rice ball?', [SAY.welcome, SAY.offer]),
  steps: {
    price: { name: 'Price', goal: 'Ask how much it is.', hint: line('いくらですか？', 'ikura desu ka?', 'How much is it?', [ANSWER.price]) },
    buy: { name: 'Buy', goal: 'Say you will take it.', hint: line('これを ください。', 'kore o kudasai', 'This one, please', [ANSWER.buy]) },
    bag: { name: 'Bag', goal: 'Do you want a bag? Say yes or no.', hint: line('はい、おねがいします。', 'hai, onegai shimasu', 'Yes, please. For no, say いいえ、だいじょうぶです (iie, daijoubu desu).', [ANSWER.bag]) },
  },
  says: { store: [...EVERYONE_SAYS, ...Object.values(SAY)], answers: Object.values(ANSWER) },
  respond(text, talk) {
    const parts = listen(text);
    return (talk.step === 'bag' && aboutBag(parts)) || eachPart(parts, talk, (part, now) => respondTo(part, now, talk));
  },
};
