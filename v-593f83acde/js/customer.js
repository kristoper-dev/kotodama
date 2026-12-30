// Swapped roles: the player is the person who works there, and the game plays the customer.
// What the customer says in more than one talk, and how every swapped talk listens. The talks are in swap-*.js.
// The customer speaks with the voice in the `answers` file, and the hints use the staff member's own voice.
// All Japanese here is AI-written and not yet checked by a fluent speaker.
import { line, EVERYONE_SAYS } from './conversation.js';
import { listen, together } from './listen.js';

export const SAY = {
  evening: 'こんばんは！', excuse: 'すみません。', yes: 'はい！', no: 'いいえ、', wrong: 'え？違いますよ。', see: 'そうですか。', here: 'はい、どうぞ。',
  thanks: 'ありがとうございます。', again: 'また来ます。', please: 'はい、お願いします。',
};
export const customerSays = (...texts) => [...EVERYONE_SAYS, ...texts];

export const EVENING = line('こんばんは！', 'konbanwa!', 'Good evening!', [SAY.evening]);
export const YES = line('はい！', 'hai!', 'Yes!', [SAY.yes]);
export const THANK_YOU = line('ありがとうございます。', 'arigatou gozaimasu.', 'Thank you.', [SAY.thanks]);
export const COME_AGAIN = line('また きます。', 'mata kimasu.', 'I will come again.', [SAY.again]);
export const PLEASE = line('はい、おねがいします。', 'hai, onegai shimasu.', 'Yes, please.', [SAY.please]);
export const PAYING = line('はい、どうぞ。', 'hai, douzo.', 'Here you are.', [SAY.here]);
const I_SEE = line('そうですか。', 'sou desu ka.', 'Oh, I see.', [SAY.see]);
const NOT_RIGHT = line('え？ ちがいますよ。', 'e? chigaimasu yo.', 'Huh? That is not right.', [SAY.wrong]);

export const joined = (...lines) => line(...['jp', 'romaji', 'english'].map((key) => lines.map((l) => l[key]).join(' ')), lines.flatMap((l) => l.say));
// "No, curry please": the customer puts it right.
export const no = (theirs) => joined(line('いいえ、', 'iie,', 'No,', [SAY.no]), theirs);

// Clear, but not what is true here. The player can say it again.
export const oops = (reply, note) => ({ ok: false, sure: true, reply, note });
export const turnedAway = (note) => oops(I_SEE, note);
export const wrongPrice = (note) => oops(NOT_RIGHT, note);
export const tip = (note) => ({ ok: false, note });

// Did they say no, or that there is none?
export const refuses = (p) => p.denied || p.has('no', 'not', 'wrong', 'refuse', 'closed', 'full');

// Looks at the whole sentence first. If that makes no sense, at each part of it: "Um... Curry, right?"
export function hearStaff(text, talk, respondTo) {
  const parts = listen(text);
  if (!parts.length) return null;
  const whole = respondTo(together(parts), talk);
  if (parts.length === 1 || (whole && (whole.ok !== false || whole.sure))) return whole;
  const outcomes = parts.map((part) => respondTo(part, talk));
  return outcomes.find((o) => o?.sure) ?? outcomes.find((o) => o && o.ok !== false) ?? whole ?? outcomes.find(Boolean) ?? null;
}

// "Thank you very much!" or "Come again!" ends a sale.
export const GOODBYE = {
  say: 'ありがとうございました！',
  step: { name: 'Goodbye', goal: 'Thank them as they leave: arigatou gozaimashita.', hint: line('ありがとう ございました！', 'arigatou gozaimashita!', 'Thank you very much! Said when it is finished', ['ありがとうございました！']) },
  heard: (p) => p.has('thanks', 'comeBack', 'noProblem') && p.only('thanks', 'comeBack', 'noProblem', 'bye', 'douzo'),
};
export const WELCOME = {
  say: 'いらっしゃいませ！',
  hint: line('いらっしゃいませ！', 'irasshaimase!', 'Welcome! Said to every customer', ['いらっしゃいませ！']),
  heard: (p) => p.has('welcome', 'greet') && p.only('welcome', 'douzo', 'howAbout', 'onigiri', 'ka'),
};
