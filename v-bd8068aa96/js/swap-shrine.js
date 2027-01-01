// Swapped: the player is the shrine person, and a visitor asks the way. The directions are true on the map in layout.js.
// All Japanese here is AI-written and not yet checked by a fluent speaker.
import { line } from './conversation.js';
import { SAY, THANK_YOU, YES, customerSays, hearStaff, joined, oops, tip } from './customer.js';

const MINE = { left: 'まっすぐ行って、左です。', right: 'まっすぐ行って、右です。', yes: 'はい、そうです！', care: 'お気をつけて！' };
// Walking down from the shrine, the store and the station are on the left and the café is on the right.
const PLACES = {
  station: { side: 'left', jp: 'えき', romaji: 'eki', english: 'station', voice: '駅' },
  cafe: { side: 'right', jp: 'きっさてん', romaji: 'kissaten', english: 'café', voice: '喫茶店' },
  store: { side: 'left', jp: 'コンビニ', romaji: 'konbini', english: 'convenience store', voice: 'コンビニ' },
};
const SIDES = { left: { jp: 'ひだり', romaji: 'hidari', voice: '左' }, right: { jp: 'みぎ', romaji: 'migi', voice: '右' } };
const where = (place) => `${PLACES[place].voice}はどこですか？`;
const echo = (side) => line(`${SIDES[side].jp}ですね。`, `${SIDES[side].romaji} desu ne.`, `On the ${side}, right?`, [`${SIDES[side].voice}ですね。`]);

function directing(p, talk) {
  const { step, facts: { place } } = talk, { side } = PLACES[place], [said, second] = p.which('side');
  const WAY = ['side', 'straight', 'place', 'have', 'here', 'douzo', 'got'];
  if (step !== 'care' && second) return { ...tip('You said both sides. Which one is it?'), sure: true };
  if (step === 'tell') {
    if (said && !p.has('ka') && p.only(...WAY)) return said === side ? { done: ['tell'], held: `way-${place}`, reply: echo(side) } : oops(echo(said), `They would go the wrong way! It is on the ${side}. Put it right: いいえ (iie), then the side.`);
    if (p.has('straight') && p.only(...WAY)) return tip('Straight on, and then? Left is ひだり (hidari), right is みぎ (migi).');
    return null;
  }
  if (step === 'yes') {
    if (said && p.only(...WAY)) return said === side ? { done: ['yes'], reply: THANK_YOU } : oops(echo(said), `Now they are mixed up. It is on the ${side}.`);
    if (p.has('no', 'wrong') && p.only()) return tip('They had it right. Say はい (hai), yes.');
    if (p.has('yes', 'got') && p.has('care') && p.only('care', 'got')) return { done: ['yes', 'care'], reply: joined(YES, THANK_YOU) };
    if (p.has('yes') && p.only('got', 'douzo')) return { done: ['yes'], reply: THANK_YOU };
    return null;
  }
  if (p.has('care', 'noProblem', 'comeBack') && p.only('care', 'noProblem', 'comeBack')) return { done: ['care'], reply: YES };
  return null;
}

export const swapWay = {
  id: 'swap-way', role: 'staff', person: 'shrine-person', title: 'Give directions', finished: 'You showed someone the way in Japanese!',
  ability: { can: 'I can give simple directions', english: 'Straight on, then left or right', did: 'you gave someone directions' },
  variants: Object.keys(PLACES).map((place) => ({ place })),
  opening({ facts: { place } }) {
    const { jp, romaji, english } = PLACES[place];
    return line(`すみません。 ${jp}は どこですか？`, `sumimasen. ${romaji} wa doko desu ka?`, `Excuse me. Where is the ${english}?`, [SAY.excuse, where(place)]);
  },
  steps: {
    tell: { name: 'Tell', goal: ({ facts: { place } }) => `Tell them: straight on (massugu), then ${PLACES[place].side} (${SIDES[PLACES[place].side].romaji}).`, hint: null },
    yes: { name: 'Check', goal: 'They are checking. Did they get it right?', hint: line('はい、そうです！', 'hai, sou desu!', 'Yes, that is right!', [MINE.yes]) },
    care: { name: 'Goodbye', goal: 'Wish them a safe trip (o-ki o tsukete).', hint: line('おきをつけて！', 'o-ki o tsukete!', 'Take care on the way!', [MINE.care]) },
  },
  hint({ step, facts: { place } }) {
    if (step !== 'tell') return this.steps[step].hint;
    const { side } = PLACES[place], { jp, romaji } = SIDES[side];
    return line(`まっすぐ いって、${jp}です。`, `massugu itte, ${romaji} desu.`, `Go straight, and it is on the ${side}.`, [MINE[side]]);
  },
  says: { shrine: Object.values(MINE), answers: customerSays(SAY.excuse, ...Object.keys(PLACES).map(where), '左ですね。', '右ですね。', SAY.thanks, SAY.yes) },
  respond: (text, talk) => hearStaff(text, talk, directing),
};
