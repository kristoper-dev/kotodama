// Swapped: the player runs the store. Sell a rice ball, and find someone the right umbrella.
// All Japanese here is AI-written and not yet checked by a fluent speaker.
import { line } from './conversation.js';
import { COME_AGAIN, EVENING, GOODBYE, PLEASE, SAY, THANK_YOU, WELCOME, customerSays, hearStaff, joined, no, oops, refuses, tip, turnedAway, wrongPrice } from './customer.js';

const HERE = { say: 'はい、どうぞ。', hint: line('はい、どうぞ。', 'hai, douzo.', 'Here you are.', ['はい、どうぞ。']) };
const PRICE = 150;
const NO_BAG = line('いいえ、だいじょうぶです。', 'iie, daijoubu desu.', 'No, I am fine.', ['いいえ、大丈夫です。']);

function selling(p, talk) {
  const { step, facts: { bag } } = talk;
  if (step === 'welcome') return WELCOME.heard(p) ? { done: ['welcome'], reply: line('いくらですか？', 'ikura desu ka?', 'How much is it?', ['いくらですか？']), note: p.has('welcome') ? '' : 'Understood! Staff usually say いらっしゃいませ (irasshaimase).' } : null;
  if (step === 'price') {
    const prices = p.which('price');
    if (prices.length === 1 && p.only('price', 'this', 'onigiri', 'total')) return prices[0] === PRICE ? { done: ['price'], reply: line('これを ください。', 'kore o kudasai.', 'This one, please.', ['これをください。']) } : wrongPrice(`That was ${prices[0]} yen. The tag says ${PRICE} yen.`);
    return p.has('onigiri', 'yes', 'douzo') ? tip('They asked the price. Say the number, then えんです (en desu).') : null;
  }
  if (step === 'bag') {
    // "fukuro wa irimasu" can also be cut as "fukuro hairimasu" (enter).
    if (p.has('bag') && !refuses(p) && !p.has('have') && p.only('bag', 'ka', 'please', 'howAbout', 'enter')) return { done: ['bag'], reply: bag ? PLEASE : NO_BAG, note: p.has('yes', 'enter', 'howAbout') ? '' : 'Understood! The whole question is ふくろは いりますか (fukuro wa irimasu ka).' };
    if (p.has('bag', 'douzo', 'thanks', 'yes', 'got')) return tip('Before you hand it over, ask if they need a bag: ふくろは いりますか (fukuro wa irimasu ka).');
    return null;
  }
  if (step === 'give') {
    if (p.has('bag') && !p.denied && !bag) return oops(NO_BAG, 'They did not want a bag. Just hand it over: どうぞ (douzo).');
    if (p.has('bag') && p.denied && bag) return oops(PLEASE, 'They did want a bag.');
    if (p.has('douzo', 'served') && p.only('douzo', 'served', 'here', 'onigiri', 'bag', 'got', 'thanks', 'comeBack', 'this')) {
      const held = bag ? 'bag' : 'onigiri';
      return p.has('thanks') ? { done: ['give', 'bye'], held, reply: joined(THANK_YOU, COME_AGAIN) } : { done: ['give'], held, reply: THANK_YOU };
    }
    return p.has('thanks', 'got') ? tip('They are still waiting for it. Say どうぞ (douzo) as you hand it over.') : null;
  }
  return GOODBYE.heard(p) ? { done: ['bye'], reply: COME_AGAIN } : null;
}

export const swapBuy = {
  id: 'swap-buy', role: 'staff', person: 'store-person', title: 'Sell a rice ball', finished: 'You served a customer in Japanese!',
  ability: { can: 'I can serve a customer in a store', english: 'Say the price, and ask about a bag', did: 'you sold a rice ball' },
  held: 'onigiri',
  variants: [{ bag: true }, { bag: false }],
  opening: EVENING,
  steps: {
    welcome: { name: 'Welcome', goal: 'A customer comes in. Welcome them (irasshaimase).', hint: WELCOME.hint },
    price: { name: 'Price', goal: `Tell them the price. The tag says ${PRICE} yen.`, hint: line('ひゃくごじゅうえん です。', 'hyaku-gojuu-en desu.', 'It is 150 yen.', ['百五十円です。']) },
    bag: { name: 'Bag', goal: 'Ask if they need a bag (fukuro).', hint: line('ふくろは いりますか？', 'fukuro wa irimasu ka?', 'Do you need a bag?', ['袋はいりますか？']) },
    give: { name: 'Give', goal: 'Hand it over: here you are.', hint: HERE.hint },
    bye: GOODBYE.step,
  },
  says: {
    store: [WELCOME.say, '百五十円です。', '袋はいりますか？', HERE.say, GOODBYE.say],
    answers: customerSays(SAY.evening, 'いくらですか？', 'これをください。', SAY.wrong, SAY.please, 'いいえ、大丈夫です。', SAY.thanks, SAY.again),
  },
  respond: (text, talk) => hearStaff(text, talk, selling),
};

const COLOURS = {
  red: { jp: 'あか', romaji: 'aka', voice: '赤' }, blue: { jp: 'あお', romaji: 'ao', voice: '青' }, yellow: { jp: 'きいろ', romaji: 'kiiro', voice: '黄色' },
};
const wish = (colour) => { const { jp, romaji, voice } = COLOURS[colour]; return line(`${jp}が いいです。`, `${romaji} ga ii desu.`, `I would like ${colour}.`, [`${voice}がいいです。`]); };
const asksColour = (p) => p.has('whichColour', 'whichOne') || p.which('colour').length > 1;

function umbrellas(p, talk) {
  const { step, facts: { colour } } = talk;
  if (step === 'have') {
    if (refuses(p) && p.only('umbrella', 'not', 'refuse', 'have', 'douzo')) return turnedAway('You said there are none, but there are some behind you. Say あります (arimasu).');
    if (p.has('have', 'yes', 'umbrella') && asksColour(p) && p.only('have', 'umbrella', 'whichColour', 'whichOne', 'colour', 'want', 'refuse', 'ka')) return { done: ['have', 'which'], reply: wish(colour) };
    if (p.has('have', 'yes', 'douzo') && !p.has('ka') && p.only('have', 'umbrella', 'douzo', 'welcome')) return { done: ['have'], reply: line('よかった！', 'yokatta!', 'Oh, good!', ['よかった！']) };
    return p.has('welcome') ? tip('A good welcome. Now answer: do you have umbrellas?') : null;
  }
  if (step === 'which') {
    if (asksColour(p) && !p.denied && p.only('whichColour', 'whichOne', 'colour', 'want', 'umbrella', 'ka', 'refuse', 'have', 'howAbout')) return { done: ['which'], reply: wish(colour) };
    if (p.has('colour', 'douzo')) return tip('You do not know their colour yet. Ask: なにいろが いいですか (nani-iro ga ii desu ka).');
    return null;
  }
  if (step === 'give') {
    const [said, second] = p.which('colour');
    const only = p.only('colour', 'umbrella', 'douzo', 'served', 'here', 'got', 'thanks', 'ka', 'refuse'); // aoi desu can be cut as ao, ii desu
    if (second) return tip('One umbrella at a time. Which colour did they ask for?');
    if ((said && said !== colour && only) || p.has('otherColour')) return { ...oops(no(wish(colour)), 'That is not the colour they asked for. Red is あか (aka), blue is あお (ao), yellow is きいろ (kiiro).'), ...(said ? { held: `umbrella-${said}` } : {}) };
    if (said && only) return p.has('thanks') ? { done: ['give', 'bye'], held: `umbrella-${colour}`, reply: joined(THANK_YOU, COME_AGAIN) } : { done: ['give'], held: `umbrella-${colour}`, reply: THANK_YOU };
    if (p.has('douzo', 'yes', 'got')) return tip('Say the colour back first, so they know you understood.');
    return null;
  }
  return GOODBYE.heard(p) ? { done: ['bye'], reply: COME_AGAIN } : null;
}

export const swapUmbrella = {
  id: 'swap-umbrella', role: 'staff', person: 'store-person', title: 'Sell an umbrella', finished: 'You found them the right umbrella, in Japanese!',
  ability: { can: 'I can help someone choose', english: 'Ask what colour they want, at a store', did: 'you sold an umbrella' },
  variants: Object.keys(COLOURS).map((colour) => ({ colour })),
  opening: line('すみません。 かさは ありますか？', 'sumimasen. kasa wa arimasu ka?', 'Excuse me. Do you have umbrellas?', [SAY.excuse, '傘はありますか？']),
  steps: {
    have: { name: 'Have', goal: 'Tell them yes, you have some (arimasu).', hint: line('はい、あります！', 'hai, arimasu!', 'Yes, we do!', ['はい、あります！']) },
    which: { name: 'Colour', goal: 'Ask what colour they would like (nani-iro).', hint: line('なにいろが いいですか？', 'nani-iro ga ii desu ka?', 'What colour would you like?', ['何色がいいですか？']) },
    give: { name: 'Give', goal: 'Say the colour back, and hand it over.', hint: null },
    bye: GOODBYE.step,
  },
  hint({ step, facts: { colour } }) {
    if (step !== 'give') return this.steps[step].hint;
    const { jp, romaji, voice } = COLOURS[colour];
    return line(`${jp}ですね。 はい、どうぞ。`, `${romaji} desu ne. hai, douzo.`, `${colour[0].toUpperCase()}${colour.slice(1)}, right? Here you are.`, [`${voice}ですね。`, HERE.say]);
  },
  says: {
    store: ['はい、あります！', '何色がいいですか？', ...Object.values(COLOURS).map((c) => `${c.voice}ですね。`), HERE.say, GOODBYE.say],
    answers: customerSays(SAY.excuse, '傘はありますか？', SAY.see, 'よかった！', ...Object.values(COLOURS).map((c) => `${c.voice}がいいです。`), SAY.no, SAY.thanks, SAY.again),
  },
  respond: (text, talk) => hearStaff(text, talk, umbrellas),
};
