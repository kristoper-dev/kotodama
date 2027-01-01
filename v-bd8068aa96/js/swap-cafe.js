// Swapped: the player runs the café. Welcome a customer, take the order, take the payment.
// All Japanese here is AI-written and not yet checked by a fluent speaker.
import { line } from './conversation.js';
import { MENU, dish, totalOf, yen } from './cafe-menu.js';
import { COME_AGAIN, EVENING, GOODBYE, PAYING, PLEASE, SAY, THANK_YOU, WELCOME, YES, customerSays, hearStaff, joined, no, oops, refuses, tip, turnedAway, wrongPrice } from './customer.js';

// At the door.
const DOOR = { open: 'はい、開いていますよ！', seat: 'はい、あります！', many: '何名様ですか？', way: 'こちらへどうぞ！' };
const THEIRS = { open: '今、開いていますか？', seat: '席はありますか？', one: '一人です。' };
const OPEN = line('いま、あいていますか？', 'ima, aite imasu ka?', 'Are you open now?', [THEIRS.open]);
const SEAT = line('せきは ありますか？', 'seki wa arimasu ka?', 'Do you have a seat?', [THEIRS.seat]);
const ONE = line('ひとりです。', 'hitori desu.', 'Just me.', [THEIRS.one]);

function atTheDoor(p, talk) {
  const { step } = talk;
  if (step === 'welcome') {
    // "Welcome! How many people?" is what staff often say in one breath.
    if (p.has('welcome', 'greet') && p.has('howMany') && p.only('welcome', 'howMany', 'ka')) return { done: ['welcome', 'open', 'people'], reply: joined(ONE, SEAT) };
    if (WELCOME.heard(p)) return { done: ['welcome'], reply: OPEN, note: p.has('welcome') ? '' : 'Understood! Staff usually say いらっしゃいませ (irasshaimase).' };
    return null;
  }
  if (step === 'open' || step === 'seat') {
    if (refuses(p) && p.only('open', 'seat', 'closed', 'full', 'not', 'refuse', 'have', 'now')) return turnedAway(step === 'open' ? 'You said no, but the café is open tonight. Say はい (hai), yes.' : 'You said there is no seat, but there is one. Say あります (arimasu).');
    if (p.has('ka')) return p.has('howMany') ? tip('Good question, but answer theirs first.') : null;
    if (step === 'open' && p.has('open', 'yes', 'douzo') && p.only('open', 'now', 'douzo', 'welcome')) return { done: ['open'], reply: SEAT };
    if (step === 'seat' && p.has('have', 'yes', 'douzo', 'open') && p.only('have', 'seat', 'open', 'douzo', 'here')) return { done: ['seat'], reply: PLEASE };
    return null;
  }
  if (p.has('two') && p.only('two', 'howMany', 'ka', 'douzo', 'here')) return { ...oops(no(ONE), 'There is only one of them. One person is ひとり (hitori).') };
  if (step === 'people') {
    if (p.has('howMany', 'one') && p.only('howMany', 'one', 'ka')) return { done: ['people'], reply: ONE };
    if (p.has('douzo', 'here')) return tip('Before you show them in, ask how many people: なんめいさまですか (nan-mei-sama desu ka).');
    return null;
  }
  if (p.has('douzo', 'here', 'comeIn') && p.only('douzo', 'here', 'comeIn', 'one', 'seat', 'got')) return { done: ['lead'], going: 'in', reply: THANK_YOU };
  if (p.has('one', 'got') && p.only('one', 'got')) return tip('You have understood them. Now show them in: どうぞ (douzo).');
  return null;
}

export const swapDoor = {
  id: 'swap-door', role: 'staff', person: 'cafe-person', title: 'Welcome a customer', finished: 'Your words did that.',
  ability: { can: 'I can welcome a customer', english: 'Say we are open, and show them to a seat', did: 'you welcomed a customer at the café' },
  opening: EVENING,
  steps: {
    welcome: { name: 'Welcome', goal: 'A customer is at your café. Welcome them (irasshaimase).', hint: WELCOME.hint },
    open: { name: 'Open', goal: 'Tell them yes, you are open.', hint: line('はい、あいていますよ！', 'hai, aite imasu yo!', 'Yes, we are open!', [DOOR.open]) },
    seat: { name: 'Seat', goal: 'Tell them yes, you have one (arimasu).', hint: line('はい、あります！', 'hai, arimasu!', 'Yes, we have one!', [DOOR.seat]) },
    people: { name: 'How many', goal: 'Ask how many people (nan-mei-sama).', hint: line('なんめいさま ですか？', 'nan-mei-sama desu ka?', 'How many people?', [DOOR.many]) },
    lead: { name: 'Show in', goal: 'Show them in: this way, please.', hint: line('こちらへ どうぞ！', 'kochira e douzo!', 'This way, please!', [DOOR.way]) },
  },
  says: { cafe: [WELCOME.say, ...Object.values(DOOR)], answers: customerSays(SAY.evening, SAY.see, SAY.please, SAY.no, SAY.thanks, ...Object.values(THEIRS)) },
  respond: (text, talk) => hearStaff(text, talk, atTheDoor),
};

// At the table. The customer orders one thing, or something to eat and something to drink.
const FOOD = ['curry', 'sandwich', 'cake'], DRINKS = ['tea', 'coffee'];
const ORDERS = [['curry', 'tea'], ['cake', 'coffee'], ['sandwich', 'tea'], ['curry', 'coffee'], ['sandwich', 'coffee'], ['cake', 'tea'], ...[...FOOD, ...DRINKS].map((id) => [id])];
const TABLE = { menu: 'はい、メニューです。', here: 'はい、どうぞ。', enjoy: 'ごゆっくりどうぞ！' };
const and = (item) => `${item.voice}と、`, please = (item) => `${item.voice}をください。`, right = (item) => `${item.voice}ですね。`;
const names = (ids) => { const items = ids.map(dish); return { items, jp: items.map((i) => i.jp).join('と '), romaji: items.map((i) => i.romaji).join(' to '), english: items.map((i) => i.english).join(' and ') }; };
function wants(ids) {
  const { items, jp, romaji, english } = names(ids);
  return line(`${jp}を ください。`, `${romaji} o kudasai.`, `${english[0].toUpperCase()}${english.slice(1)}, please.`, [...items.slice(0, -1).map(and), please(items.at(-1))]);
}

function atTheTable(p, talk) {
  const { step, facts: { ids } } = talk;
  const named = [...p.which('food'), ...p.which('drink')], matches = named.length === ids.length && ids.every((id) => named.includes(id));
  const DISHES = ['food', 'drink', 'number', 'heat'];
  const notThat = () => oops(no(wants(ids)), 'That is not what they asked for. Listen again, then say it back.');
  if (p.has('order') && p.only('order', 'ka', 'howAbout', 'please')) return step === 'menu' ? tip('They want to see the menu first. Hand it over: どうぞ (douzo).') : step === 'order' ? { reply: wants(ids), note: 'They said their order again.' } : null;
  if (step === 'menu') {
    if (refuses(p) && p.only('menu', 'not', 'refuse', 'have')) return turnedAway('You said there is no menu, but you have one. Say どうぞ (douzo) as you hand it over.');
    if (p.has('menu', 'douzo') && p.only('menu', 'douzo', 'here', 'got', 'wait', 'served')) return { done: ['menu'], table: { items: ['water', 'menu'] }, reply: wants(ids) };
    if (p.has('yes', 'got') && p.only('got', 'wait')) return tip('They are waiting for it. Say どうぞ (douzo) as you hand it over.');
    return null;
  }
  if (step === 'order') {
    if (named.length && p.has('please', 'want')) return tip('That is how a customer orders. To check an order, end with ですね (desu ne).');
    if (named.length && !p.has('ka', 'not') && p.only(...DISHES, 'got', 'wait')) return matches ? { done: ['order'], reply: YES, note: p.has('desu', 'got') ? '' : 'Understood! Ending with ですね (desu ne) is more polite.' } : notThat();
    if (named.length && p.has('ka') && p.only(...DISHES, 'ka')) return matches ? { done: ['order'], reply: YES } : notThat();
    if (named.length && p.has('douzo', 'served') && p.only(...DISHES, 'got', 'douzo', 'served')) return matches ? bring(ids) : notThat();
    if (p.has('drink', 'other', 'onigiri') && p.only(...DISHES, 'other', 'onigiri')) return notThat();
    if (p.has('yes', 'got', 'douzo', 'served')) return tip('Show that you understood. Say the order back, then ですね (desu ne).');
    return null;
  }
  if (step === 'serve') {
    if (named.length && !matches) return p.only(...DISHES, 'douzo', 'served', 'here') ? notThat() : null;
    if (p.has('enjoy') && p.has('douzo') && p.only(...DISHES, 'douzo', 'served', 'here', 'enjoy')) return enjoyed(['serve', 'enjoy'], ids);
    if (p.has('douzo', 'served') && p.only(...DISHES, 'douzo', 'served', 'here')) return bring(ids);
    if (p.has('wait', 'got') && p.only('wait', 'got')) return { reply: YES, note: 'They are happy to wait. When you bring it, say どうぞ (douzo).' };
    return null;
  }
  if (p.has('enjoy') && p.only('enjoy', 'douzo')) return enjoyed(['enjoy'], ids);
  if (p.has('douzo') && p.only('douzo')) return tip('Nearly! Add ごゆっくり (go-yukkuri) before どうぞ (douzo).');
  return null;
}
const bring = (ids) => ({ done: ['order', 'serve'], table: { items: ['water', ...ids] }, memory: { ordered: ids }, reply: line('いただきます。', 'itadakimasu.', 'Thank you for this food.', ['いただきます。']) });
const enjoyed = (done, ids) => ({ done, table: { items: ['water', ...ids], eaten: true }, memory: { ordered: ids }, reply: line('おいしいです！', 'oishii desu!', 'It is delicious!', ['おいしいです！']) });

export const swapOrder = {
  id: 'swap-order', role: 'staff', person: 'cafe-person', place: 'cafe', title: 'Take an order', finished: 'You took an order in Japanese, and they loved it!',
  ability: { can: 'I can take an order', english: 'Say it back, and bring it to the table', did: 'you took an order at the café' },
  table: { items: ['water'] },
  variants: ORDERS.map((ids) => ({ ids })),
  opening: line('メニューを ください。', 'menyuu o kudasai.', 'The menu, please.', ['メニューをください。']),
  steps: {
    menu: { name: 'Menu', goal: 'Give them the menu. “Here you are” is douzo.', hint: line('はい、メニューです。 どうぞ。', 'hai, menyuu desu. douzo.', 'Here is the menu.', [TABLE.menu, TABLE.here]) },
    order: { name: 'Order', goal: 'Say the order back, to check it. End with desu ne.', hint: null },
    serve: { name: 'Serve', goal: 'Bring it to them: here you are.', hint: line('はい、どうぞ。', 'hai, douzo.', 'Here you are.', [TABLE.here]) },
    enjoy: { name: 'Enjoy', goal: 'Tell them to take their time (go-yukkuri).', hint: line('ごゆっくり どうぞ！', 'go-yukkuri douzo!', 'Take your time, enjoy!', [TABLE.enjoy]) },
  },
  hint({ step, facts: { ids } }) {
    if (step !== 'order') return this.steps[step].hint;
    const { items, jp, romaji, english } = names(ids);
    return line(`${jp}ですね。`, `${romaji} desu ne.`, `${english[0].toUpperCase()}${english.slice(1)}, right?`, [...items.slice(0, -1).map(and), right(items.at(-1))]);
  },
  says: {
    cafe: [...Object.values(TABLE), ...FOOD.map(dish).map(and), ...MENU.map(right)],
    answers: customerSays('メニューをください。', ...FOOD.map(dish).map(and), ...MENU.map(please), SAY.no, SAY.yes, 'いただきます。', 'おいしいです！'),
  },
  respond: (text, talk) => hearStaff(text, talk, atTheTable),
};

// The bill. It adds up what they ordered.
const orderOf = (talk) => talk.memory.ordered ?? ORDERS[0];
const priceOf = (ids) => `${yen(totalOf(ids)).voice}です。`;
const FED = line('ごちそうさまでした。', 'gochisousama deshita.', 'Thank you for the meal.', ['ごちそうさまでした。']);

function paying(p, talk) {
  const total = totalOf(orderOf(talk)), prices = p.which('price');
  if (talk.step === 'bill') {
    if (prices.length === 1 && !p.has('?') && p.only('price', 'bill', 'total', 'thanks', 'got', 'please')) return prices[0] === total ? { done: ['bill'], reply: PAYING } : wrongPrice(`That was ${prices[0]} yen. The bill is ${total} yen.`);
    if (p.has('yes', 'got', 'bill', 'wait')) return tip('Now tell them how much it is, ending with えんです (en desu).');
    return null;
  }
  if (GOODBYE.heard(p)) {
    if (talk.has('thanks')) return { done: ['bye'], going: 'out', reply: COME_AGAIN };
    if (p.has('comeBack') && p.has('thanks')) return { done: ['thanks', 'bye'], going: 'out', reply: joined(FED, COME_AGAIN) };
    if (p.has('thanks')) return { done: ['thanks'], reply: FED };
    return tip('First thank them for paying: ありがとうございました (arigatou gozaimashita).');
  }
  if (talk.has('thanks') && p.has('bye', 'care') && p.only('bye', 'care')) return { done: ['bye'], going: 'out', reply: COME_AGAIN };
  return null;
}

export const swapPay = {
  id: 'swap-pay', role: 'staff', person: 'cafe-person', place: 'cafe', title: 'Take the payment', finished: 'You looked after a customer in Japanese!',
  ability: { can: 'I can say what a meal costs', english: 'Tell a customer the bill, and say goodbye', did: 'you took the payment at the café' },
  opening: line('おかいけいを おねがいします。', 'o-kaikei o onegai shimasu.', 'The bill, please.', ['お会計をお願いします。']),
  steps: {
    bill: { name: 'Bill', goal: (talk) => `Tell them the bill: ${orderOf(talk).map(dish).map((d) => `${d.english} ${d.price}`).join(' + ')} = ${totalOf(orderOf(talk))} yen.`, hint: null },
    thanks: { ...GOODBYE.step, name: 'Thank', goal: 'They paid. Thank them: arigatou gozaimashita.' },
    bye: { name: 'Goodbye', goal: 'Ask them to come again (mata douzo).', hint: line('またどうぞ！', 'mata douzo!', 'Come again!', ['またどうぞ！']) },
  },
  hint(talk) {
    if (talk.step !== 'bill') return this.steps[talk.step].hint;
    const total = totalOf(orderOf(talk)), { jp, romaji } = yen(total);
    return line(`${jp}です。`, `${romaji} desu.`, `That is ${total} yen.`, [priceOf(orderOf(talk))]);
  },
  says: { cafe: [...new Set(ORDERS.map(priceOf)), GOODBYE.say, 'またどうぞ！'], answers: customerSays('お会計をお願いします。', SAY.here, SAY.wrong, 'ごちそうさまでした。', SAY.again) },
  respond: (text, talk) => hearStaff(text, talk, paying),
};
