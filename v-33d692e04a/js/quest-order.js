// Café, at the table: ask for the menu, order one thing or several, and say the words before eating.
// All Japanese here is AI-written and not yet checked by a fluent speaker.
import { line, eachPart, EVERYONE_SAYS } from './conversation.js';
import { listen } from './listen.js';
import { MENU, dish } from './cafe-menu.js';
import { suits } from './level.js';

const SAY = {
  water: 'お水をどうぞ。', menu: 'はい、メニューです。', here: 'はい、どうぞ。', enjoy: 'ごゆっくりどうぞ！', none: 'すみません、それはありません。', guess: 'コーヒーですか？',
};
const and = (item) => `${item.voice}と、`, last = (item) => `${item.voice}ですね。`;
const ANSWER = { menu: 'メニューをください。', order: 'カレーをください。', eat: 'いただきます。' };
const HERE = ['はい、どうぞ。', 'hai, douzo.', 'Here you are.'];

// "Curry and tea, right? Here you are."
function serve(ids) {
  const items = ids.map(dish), names = (key, word) => items.map((item) => item[key]).join(word);
  const english = names('english', ', ').replace(/, (?=[^,]*$)/, ' and ');
  return line(`${names('jp', 'と ')}ですね。 ${HERE[0]}`, `${names('romaji', ' to ')} desu ne. ${HERE[1]}`, `${english[0].toUpperCase()}${english.slice(1)}, right? ${HERE[2]}`,
    [...items.slice(0, -1).map(and), last(items.at(-1)), SAY.here]);
}
const NONE = line('すみません、それは ありません。', 'sumimasen, sore wa arimasen.', 'Sorry, we do not have that.', [SAY.none]);
const bring = (ids) => ({ done: ['menu', 'order'], table: { items: ['water', ...ids] }, memory: { ordered: ids }, facts: { guessed: false }, reply: serve(ids) });
const ASKING = ['drink', 'food', 'please', 'want', 'number', 'heat'];

function respondTo(part, talk) {
  const named = [...part.which('food'), ...part.which('drink')];
  const ids = named.filter((id) => id !== 'water' && suits(dish(id), talk.level));
  const polite = part.has('please', 'want');

  if (part.has('menu') && part.only('menu', 'please', 'want', 'have', 'ka') && !talk.has('order')) {
    return { done: ['menu'], table: { items: ['water', 'menu'] }, reply: line('はい、メニューです。 どうぞ。', 'hai, menyuu desu. douzo.', 'Here is the menu.', [SAY.menu, SAY.here]),
      note: polite || part.has('have') ? '' : 'Understood! Adding をください (o kudasai) makes it a polite request.' };
  }
  if (!talk.has('eat') && ids.length && part.only(...ASKING)) return { ...bring(ids), note: polite || talk.facts.guessed || talk.has('order') ? '' : 'Understood! Adding をください (o kudasai) makes it a polite request.' };
  if (!talk.has('order')) {
    if (named.includes('water') && part.only(...ASKING)) return { reply: line('おみずを どうぞ。', 'o-mizu o douzo.', 'Here is your water.', [SAY.water]), note: 'Water is free here. Now order something from the menu.' };
    if (talk.facts.guessed && part.has('yes') && part.only()) return bring(['coffee']);
    if (part.has('have', 'please') && part.has('other', 'onigiri', 'umbrella', 'bag')) return { ok: false, reply: NONE, note: 'That is not on the menu.' };
    if (part.has('have') && ids.length && part.only('drink', 'food', 'have', 'ka')) return { ok: false, sure: true, reply: line(HERE[0], HERE[1], 'Yes, please go ahead.', [SAY.here]), note: 'They have it. Now ask for it, with をください (o kudasai).' };
    if (part.has('please') && part.has('?')) return { ok: false, facts: { guessed: true }, reply: line('コーヒーですか？', 'koohii desu ka?', 'Coffee, is it?', [SAY.guess]), note: 'They did not catch that, so they are guessing. Say はい (hai) for yes, or いいえ (iie) and what you want.' };
    if (part.has('please')) return { ok: false, note: talk.has('menu') ? 'Say what you would like first, such as カレー (karee).' : 'Say what you would like: メニュー (menyuu) is the menu.' };
    if (part.has('call') && part.only()) return { reply: line('はい、どうぞ。', 'hai, douzo.', 'Yes, go ahead.', [SAY.here]), note: 'They are listening.' };
    return null;
  }
  if (part.has('eat') && part.only('eat', 'thanks')) return { done: ['eat'], table: { items: ['water', ...talk.memory.ordered], eaten: true }, reply: line('ごゆっくり どうぞ！', 'go-yukkuri douzo!', 'Take your time, enjoy!', [SAY.enjoy]) };
  if (part.has('thanks') && part.only('thanks')) return { ok: false, note: 'They are happy to hear it. Before eating, people also say いただきます (itadakimasu).' };
  return null;
}

export const order = {
  id: 'order', person: 'cafe-person', place: 'cafe', title: 'Order at the table', finished: 'You ordered in Japanese, and enjoyed it!',
  ability: { can: 'I can order at a café', english: 'Ask for the menu, then food and drink', did: 'you ordered at the café' },
  menu: MENU, table: { items: ['water'] },
  opening: line('おみずを どうぞ。', 'o-mizu o douzo.', 'Here is your water.', [SAY.water]),
  steps: {
    menu: { name: 'Menu', goal: 'Ask for the menu (menyuu).', hint: line('メニューを ください。', 'menyuu o kudasai', 'The menu, please', [ANSWER.menu]) },
    order: { name: 'Order', goal: 'Order from the menu. To order two things, say to (and) between them.', hint: line('カレーを ください。', 'karee o kudasai', 'Curry, please', [ANSWER.order]) },
    eat: { name: 'Eat', goal: 'Before you eat, say itadakimasu.', hint: line('いただきます。', 'itadakimasu', 'Said before eating, like “thank you for this food”', [ANSWER.eat]) },
  },
  says: { cafe: [...EVERYONE_SAYS, ...Object.values(SAY), ...MENU.slice(0, -1).map(and), ...MENU.map(last)], answers: Object.values(ANSWER) },
  respond: (text, talk) => eachPart(listen(text), talk, respondTo),
};
