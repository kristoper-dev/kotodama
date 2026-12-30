// Store: ask for something you cannot see, an umbrella, and choose a colour.
// All Japanese here is AI-written and not yet checked by a fluent speaker.
import { line, eachPart, EVERYONE_SAYS, THANKS } from './conversation.js';
import { listen } from './listen.js';

const SAY = {
  welcome: 'いらっしゃいませ！', have: 'はい、あります！', which: '何色がいいですか？', none: 'すみません、それはありません。',
  colours: '赤と青と黄色があります。', here: 'はい、どうぞ。', again: 'ありがとうございました！', comeBack: 'またどうぞ！',
  red: '赤ですね。', blue: '青ですね。', yellow: '黄色ですね。',
};
const ANSWER = { ask: '傘はありますか？', colour: '赤がいいです。' };
const COLOURS = {
  red: ['あかですね。', 'aka desu ne.', 'Red, right?'],
  blue: ['あおですね。', 'ao desu ne.', 'Blue, right?'],
  yellow: ['きいろですね。', 'kiiro desu ne.', 'Yellow, right?'],
};
const HAVE = line('はい、あります！ なにいろが いいですか？', 'hai, arimasu! nani-iro ga ii desu ka?', 'Yes, we do! What colour would you like?', [SAY.have, SAY.which]);
const NO_SUCH_THING = line('すみません、それは ありません。', 'sumimasen, sore wa arimasen.', 'Sorry, we do not have that.', [SAY.none]);
const NO_SUCH_COLOUR = line('すみません、それは ありません。 あかと あおと きいろが あります。', 'sumimasen, sore wa arimasen. aka to ao to kiiro ga arimasu.',
  'Sorry, we do not have that one. We have red, blue and yellow.', [SAY.none, SAY.colours]);
const handOver = (colour) => {
  const [jp, romaji, english] = COLOURS[colour];
  return line(`${jp} はい、どうぞ。`, `${romaji} hai, douzo.`, `${english} Here you are.`, [SAY[colour], SAY.here]);
};

function respondTo(part, talk) {
  const [colour, second] = part.which('colour');
  const wantsIt = part.has('have', 'please', 'want');
  if (part.has('umbrella') && wantsIt && part.only('umbrella', 'have', 'ka', 'please', 'want', 'number', 'colour') && !second) {
    if (colour) return { done: ['ask', 'colour'], held: `umbrella-${colour}`, reply: handOver(colour) };
    if (!talk.has('ask')) return { done: ['ask'], reply: HAVE, note: part.has('have') ? '' : 'Understood! To ask if they have something, say はありますか (wa arimasu ka).' };
  }
  if (talk.has('ask') && part.has('colour') && part.only('colour', 'umbrella', 'please', 'want', 'number')) {
    if (second) return { ok: false, sure: true, note: 'One umbrella at a time. Which colour would you like?' };
    return { done: ['colour'], held: `umbrella-${colour}`, reply: handOver(colour) };
  }
  if (talk.has('ask') && !talk.has('colour') && part.has('otherColour')) return { ok: false, sure: true, reply: NO_SUCH_COLOUR };
  if (part.has('thanks') && part.only('thanks')) {
    if (talk.has('colour')) return { done: ['thanks'], reply: line('ありがとう ございました！ またどうぞ！', 'arigatou gozaimashita! mata douzo!', 'Thank you! Come again!', [SAY.again, SAY.comeBack]) };
    return { ok: false, note: 'They heard your thank-you, but you have no umbrella yet.' };
  }
  if (talk.has('ask')) return null;
  if (part.has('umbrella') && part.only('umbrella')) return { ok: false, note: 'They heard "umbrella". Ask if they have one: add はありますか (wa arimasu ka).' };
  if (part.has('have', 'please') && part.has('?', 'other', 'onigiri', 'food', 'drink', 'bag', 'seat')) return { ok: false, reply: NO_SUCH_THING, note: 'You asked for something else. An umbrella is かさ (kasa).' };
  if (part.has('have')) return { ok: false, note: 'Say what you are looking for first. An umbrella is かさ (kasa).' };
  return null;
}

export const umbrella = {
  id: 'umbrella', person: 'store-person', title: 'Find an umbrella', finished: 'You found an umbrella in Japanese! It is yours to carry.',
  ability: { can: 'I can ask if a store has something', english: 'For things I cannot see', did: 'you asked a store for an umbrella' },
  opening: line('いらっしゃいませ！', 'irasshaimase!', 'Welcome!', [SAY.welcome]),
  steps: {
    ask: { name: 'Ask', goal: 'You see no umbrellas. Ask if they have one. Umbrella is kasa.', hint: line('かさは ありますか？', 'kasa wa arimasu ka?', 'Do you have umbrellas?', [ANSWER.ask]) },
    colour: { name: 'Colour', goal: 'Choose a colour: red (aka), blue (ao) or yellow (kiiro).', hint: line('あかが いいです。', 'aka ga ii desu', 'I would like red', [ANSWER.colour]) },
    thanks: { name: 'Thank', goal: 'Thank them.', hint: THANKS.hint },
  },
  says: { store: [...EVERYONE_SAYS, ...Object.values(SAY)], answers: [...Object.values(ANSWER), THANKS.say] },
  respond: (text, talk) => eachPart(listen(text), talk, respondTo),
};
