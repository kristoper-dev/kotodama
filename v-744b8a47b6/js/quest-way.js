// Shrine: ask where a place is, and show you followed the answer. The directions are true on the map in layout.js.
// All Japanese here is AI-written and not yet checked by a fluent speaker.
import { line, eachPart, EVERYONE_SAYS, THANKS } from './conversation.js';
import { listen } from './listen.js';

const SAY = {
  evening: 'こんばんは！', station: '駅ですか？', cafe: '喫茶店ですか？', store: 'コンビニですか？', left: 'まっすぐ行って、左です。', right: 'まっすぐ行って、右です。',
  yes: 'はい、そうです！', noLeft: 'いいえ、左です。', noRight: 'いいえ、右です。', unknown: 'すみません、わかりません。', care: 'お気をつけて！',
};
const ANSWER = { where: '駅はどこですか？', left: '左ですね。', right: '右ですね。' };
// Walking down from the shrine, the store and the station are on your left and the café is on your right.
const PLACES = {
  station: { side: 'left', echo: ['えきですか？', 'eki desu ka?', 'The station?'] },
  store: { side: 'left', echo: ['コンビニですか？', 'konbini desu ka?', 'The convenience store?'] },
  cafe: { side: 'right', echo: ['きっさてんですか？', 'kissaten desu ka?', 'The café?'] },
};
const SIDES = { left: ['ひだり', 'hidari'], right: ['みぎ', 'migi'] };

// The English leaves the side out, so that understanding it is up to the player.
function directions(place) {
  const { side, echo: [jp, romaji, english] } = PLACES[place], [kana, sound] = SIDES[side];
  return line(`${jp} まっすぐ いって、${kana}です。`, `${romaji} massugu itte, ${sound} desu.`, `${english} Go straight, and it is on the… left or right?`, [SAY[place], SAY[side]]);
}
const no = (side) => line(`いいえ、${SIDES[side][0]}です。`, `iie, ${SIDES[side][1]} desu.`, 'No, the other side.', [side === 'left' ? SAY.noLeft : SAY.noRight]);

function respondTo(part, talk) {
  const [place, second] = part.which('place');
  if (part.has('where', 'go') && !talk.has('confirm')) {
    if (place && !second && part.only('place', 'where', 'go', 'ka', 'please')) return { done: ['ask'], facts: { place }, reply: directions(place) };
    if (part.has('?', 'otherPlace', 'other', 'food')) return { ok: false, reply: line('すみません、わかりません。', 'sumimasen, wakarimasen.', 'Sorry, I do not know.', [SAY.unknown]), note: 'They know えき (eki, station), きっさてん (kissaten, café) and コンビニ (konbini, store).' };
    return { ok: false, note: 'Say one place first, such as えき (eki, station).' };
  }
  if (!talk.has('ask') && part.has('place') && part.only('place', 'ka')) return { ok: false, note: 'You said the place. Now ask where it is: はどこですか (wa doko desu ka).' };
  if (talk.has('ask') && !talk.has('confirm')) {
    const { side } = PLACES[talk.facts.place], [said, both] = part.which('side');
    if (said && !both && part.only('side', 'straight', 'got', 'ka')) {
      if (said !== side) return { ok: false, sure: true, reply: no(side), note: 'Not that side. Listen again: ひだり (hidari) is left, みぎ (migi) is right.' };
      return { done: ['confirm'], held: `way-${talk.facts.place}`, reply: line('はい、そうです！', 'hai, sou desu!', 'Yes, that is right!', [SAY.yes]) };
    }
    if (part.has('got', 'yes', 'thanks') && part.only('got', 'thanks')) return { ok: false, note: 'Show them you followed. Say the side back.' };
  }
  if (part.has('thanks') && part.only('thanks')) {
    if (talk.has('confirm')) return { done: ['thanks'], reply: line('おきをつけて！', 'o-ki o tsukete!', 'Take care on the way!', [SAY.care]) };
    return { ok: false, note: 'They heard your thank-you. Try the goal below.' };
  }
  return null;
}

export const way = {
  id: 'way', person: 'shrine-person', title: 'Ask the way', finished: 'You asked the way in Japanese! Follow the lights on the ground.',
  ability: { can: 'I can ask where something is', english: 'And follow a short answer', did: 'you asked the way' },
  opening: line('こんばんは！', 'konbanwa!', 'Good evening!', [SAY.evening]),
  steps: {
    ask: { name: 'Ask', goal: 'Ask where the station (eki) is. The café (kissaten) or store (konbini) is fine too.', hint: line('えきは どこですか？', 'eki wa doko desu ka?', 'Where is the station?', [ANSWER.where]) },
    confirm: { name: 'Check', goal: 'Which side is it on? Say it back. Left is hidari, right is migi.', hint: line('ひだりですね。', 'hidari desu ne', 'On the left, is that it?', [ANSWER.left]) },
    thanks: { name: 'Thank', goal: 'Thank them.', hint: THANKS.hint },
  },
  hint({ step, facts }) {
    if (step !== 'confirm' || PLACES[facts.place].side === 'left') return this.steps[step].hint;
    return line('みぎですね。', 'migi desu ne', 'On the right, is that it?', [ANSWER.right]);
  },
  says: { shrine: [...EVERYONE_SAYS, ...Object.values(SAY)], answers: [...Object.values(ANSWER), THANKS.say] },
  respond(text, talk) {
    const parts = listen(text);
    if (new Set(parts.flatMap((p) => p.which('side'))).size > 1) return { ok: false, sure: true, note: 'You said both sides. Which one is it?' };
    return eachPart(parts, talk, respondTo);
  },
};
