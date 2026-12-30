// Café: ask for a drink. An order she cannot make out gets a guess, and the player puts it right.
// All Japanese here is AI-written and not yet checked by a fluent speaker.
import { line, eachPart, EVERYONE_SAYS, THANKS } from './conversation.js';
import { listen } from './listen.js';

const SAY = {
  welcome: 'いらっしゃいませ！', yes: 'はい、何にしますか？', here: 'はい、どうぞ。', enjoy: 'ごゆっくりどうぞ！', wehave: 'はい、あります！', none: 'すみません、それはありません。',
  tea: 'お茶ですね。', water: 'お水ですね。', coffee: 'コーヒーですね。',
};
const ANSWER = { call: 'すみません。', order: 'お茶をください。' };
const DRINKS = {
  tea: ['おちゃですね。', 'ocha desu ne.', 'Tea, right?'],
  water: ['おみずですね。', 'o-mizu desu ne.', 'Water, right?'],
  coffee: ['コーヒーですね。', 'koohii desu ne.', 'Coffee, right?'],
};
const serve = (drink) => {
  const [jp, romaji, english] = DRINKS[drink];
  return line(`${jp} はい、どうぞ。`, `${romaji} hai, douzo.`, `${english} Here you are.`, [SAY[drink], SAY.here]);
};
const MENU = 'They have みず (mizu, water), おちゃ (ocha, tea) and コーヒー (koohii, coffee).';

function respondTo(part, talk) {
  const [drink, second] = part.which('drink');
  if (drink && part.only('drink', 'please', 'want', 'number', 'heat')) {
    if (second) return { ok: false, sure: true, note: 'One drink at a time. Which one would you like?' };
    const polite = part.has('please', 'want');
    return {
      done: ['call', 'order'], held: drink, reply: serve(drink),
      note: polite || talk.has('order') ? '' : 'Understood! Adding をください (o kudasai) makes it a polite request.',
    };
  }
  if (part.has('thanks') && part.only('thanks')) {
    if (talk.has('order')) return { done: ['thanks'], reply: line('ごゆっくり どうぞ！', 'go-yukkuri douzo!', 'Take your time, enjoy!', [SAY.enjoy]) };
    return { ok: false, note: 'They heard your thank-you, but you have no drink yet.' };
  }
  if (talk.has('order')) return null;
  if (part.has('drink', 'other') && part.has('have')) {
    if (drink) return { ok: false, sure: true, reply: line('はい、あります！', 'hai, arimasu!', 'Yes, we do!', [SAY.wehave]), note: 'They have it. Now ask for it, with をください (o kudasai).' };
    return { ok: false, reply: line('すみません、それは ありません。', 'sumimasen, sore wa arimasen.', 'Sorry, we do not have that.', [SAY.none]), note: MENU };
  }
  if (part.has('please')) {
    if (part.has('other')) return { ok: false, reply: line('すみません、それは ありません。', 'sumimasen, sore wa arimasen.', 'Sorry, we do not have that.', [SAY.none]), note: MENU };
    if (part.has('?')) return { ok: false, held: 'coffee', reply: serve('coffee'), note: 'They did not catch that, so they guessed. Put it right: say いいえ (iie, no), then the drink you want.' };
    return { ok: false, note: `Say which drink first. ${MENU}` };
  }
  if (part.has('call') && part.only()) {
    if (talk.has('call')) return { ok: false, note: 'They are listening. Now say what you would like.' };
    return { done: ['call'], reply: line('はい、なにに しますか。', 'hai, nani ni shimasu ka.', 'Yes, what will you have?', [SAY.yes]) };
  }
  return null;
}

export const drink = {
  id: 'drink', person: 'cafe-person', title: 'Order a drink', finished: 'You ordered a drink in Japanese! It is yours to carry.',
  ability: { can: 'I can order a drink', english: 'Politely, at a café', did: 'you ordered a drink' },
  opening: line('いらっしゃいませ！', 'irasshaimase!', 'Welcome!', [SAY.welcome]),
  steps: {
    call: { name: 'Call', goal: 'Get their attention politely.', hint: line('すみません。', 'sumimasen', 'Excuse me', [ANSWER.call]) },
    order: { name: 'Order', goal: 'Ask for a drink: water (mizu), tea (ocha) or coffee (koohii).', hint: line('おちゃを ください。', 'ocha o kudasai', 'Tea, please', [ANSWER.order]) },
    thanks: { name: 'Thank', goal: 'Thank them.', hint: THANKS.hint },
  },
  says: { cafe: [...EVERYONE_SAYS, ...Object.values(SAY)], answers: [...Object.values(ANSWER), THANKS.say] },
  respond: (text, talk) => eachPart(listen(text), talk, respondTo),
};
