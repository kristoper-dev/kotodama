// The first quest: greet, say your name, finish politely.
// Decides what the player MEANT and what the person answers. No drawing or page code.
// Tested by tools/check_quest.mjs. All Japanese here is AI-written and not yet checked by a fluent speaker.
import { contains, plain, sameWord, spellOut, toRomaji } from './japanese.js';
import { NAMES, spokenName } from './spoken-names.js';

// `say` is what the voice says: the names of recordings in voice/cafe.json (or voice/answers.json for the hints), played one after another.
// They use kanji and no spaces, because the recording tool reads that more clearly.
const line = (jp, romaji, english, say = []) => ({ jp, romaji, english, say: say.filter(Boolean) });
const SAY = {
  evening: 'こんばんは！', sorry: 'えっと…すみません、もう一度お願いします。', again: 'ん？もう一度、いいですか？', japanese: '日本語でお願いします！',
  meet: 'はじめまして！', name: 'お名前は？', yoroshiku: 'どうぞよろしく。', likewise: 'こちらこそ、よろしくお願いします！', excuse: 'すみません。',
};
// The answers, spoken for the player to copy.
const ANSWER = { greet: 'はじめまして。', close: 'よろしくお願いします。' };
const iAm = (kana) => `${kana}です。`;
const right = (kana) => `${kana}さんですね。`, call = (kana) => `${kana}さん！`;
export const RECORDINGS = {
  cafe: [...Object.values(SAY), ...NAMES.flatMap(([, kana]) => [right(kana), call(kana)])],
  answers: [...Object.values(ANSWER), ...NAMES.map(([, kana]) => iAm(kana))],
};
const withName = (name, build) => { const kana = spokenName(name); return kana && build(kana); };

export const STEPS = {
  greet: {
    goal: 'Greet them. It is your first time meeting.',
    hint: line('はじめまして。', 'hajimemashite', 'Nice to meet you (first time only)', [ANSWER.greet]),
  },
  name: {
    goal: 'Tell them your name.',
    hint: line('レオです。', 'Reo desu', 'I’m Leo. Say your own name in place of Leo.', [iAm('レオ')]),
  },
  close: {
    goal: 'Finish politely.',
    hint: line('よろしく おねがいします。', 'yoroshiku onegai shimasu', 'I look forward to knowing you', [ANSWER.close]),
  },
};

// The answer to show and say. Uses the player's own name when it is known and there is a recording of it.
export function hintFor(step, name = '') {
  const kana = step === 'name' && spokenName(name);
  if (!kana) return STEPS[step].hint;
  const romaji = toRomaji(kana);
  return line(iAm(kana), `${romaji[0].toUpperCase()}${romaji.slice(1)} desu`, `I’m ${name}.`, [iAm(kana)]);
}
const ORDER = ['greet', 'name', 'close'];

const OPENING = line('こんばんは！', 'konbanwa!', 'Good evening!', [SAY.evening]);
const CONFUSED = [
  line('えっと… すみません、もういちど おねがいします。', 'etto... sumimasen, mou ichido onegai shimasu.', 'Um... sorry, once more please.', [SAY.sorry]),
  line('ん？ もういちど いいですか。', 'n? mou ichido ii desu ka.', 'Hm? Could you say that again?', [SAY.again]),
];

const GREETINGS = ['はじめまして', 'こんばんは', 'こんにちは'];
const PHRASES = [
  /(どうぞ\s*)?よろしく(\s*お?ねがい\s*(いた)?します)?/g, /お?ねがい\s*(いた)?します/g,
  /はじめまして|こんばん[はわ]|こんにち[はわ]|おはよう(\s*ございます)?/g,
  /\b(do+u?zo\s+)?yoroshiku(\s+onegai\s*(ita)?shimasu)?\b/gi, /\bonegai\s*(ita)?shimasu\b/gi,
  /\bhajime\s*mashite\b|\bko[nm]\s?ban\s?[wh]a\b|\bkon\s?nichi\s?[wh]a\b|\bohayo+u?(\s+gozaimasu)?\b/gi,
];
const LONG_WORDS = ['はじめまして', 'こんにちは', 'こんばんは', 'よろしく', 'おねがいします', 'おねがい'];

// "I am..." and "my name is...", then the ways to end the sentence.
const LEAD = new RegExp([
  '^(?:(?:わたし|わたくし|ぼく|おれ)\\s*の\\s*)?(?:お?なまえ)\\s*[はわ]\\s*',
  '^(?:わたし|わたくし|ぼく|おれ)(?:\\s*[はわ]\\s*|\\s+|(?=[ァ-ヶ一-龯A-Za-z]))',
  '^(?:(?:watashi|watakushi|boku|ore)\\s+no\\s+)?(?:o)?namae\\s*(?:wa|ha)\\s+',
  '^(?:watashi|watakushi|boku|ore)\\s*(?:wa|ha)?\\s+',
].join('|'), 'i');
const ENDING = /\s*(?:です|だよ|と\s*もうします|(?:と|って)\s*いいます|desu|\s(?:des|da|dayo)|\sto\s+mou?shimasu|\s(?:to|tte)\s+(?:ii|i)masu)(?:\s*(?:よ|yo))?$|(?<=[ァ-ヶー一-龯])だ$/i;

// Real answers, but not names. Compared by sound, so any spelling counts.
const NOT_NAMES = [
  'はい', 'いいえ', 'うん', 'ううん', 'ええと', 'えっと', 'ありがとう', 'ありがとうございます', 'どうも', 'すみません', 'ごめんなさい',
  'さようなら', 'またね', 'おやすみなさい', 'なん', 'なに', '何', 'だれ', '誰', 'なまえ', 'わたし', 'ぼく', 'おれ', 'げんき', '元気', 'おげんき', 'お元気',
  'がくせい', '学生', 'かいしゃいん', '会社員', 'エンジニア', 'デザイナー', 'きょうし', '教師', 'せんせい', '先生', 'かんごし', '看護師',
  'にほんご', '日本語', 'えいご', '英語', 'コーヒー', 'みず', '水', 'すき', '好き', 'おいしい', 'いい', 'だいじょうぶ', '大丈夫', 'そう', 'どうぞ',
].map(plain);
const NOT_A_NAME = /じゃ\s*(ない|あり)|では\s*(ない|あり)|ません|(ました|ます|から|ですか|すき|好き)$|[ァ-ヶー本](人|じん)$|desu\s*ka|\bja\s*nai|\bdewa\s+(nai|ari)|masen|\Bmasu\b|mashita|\S\s+(kara|ga)\b|\S\s*jin$|[0-9?？]/i;
const ENGLISH = /\b(my name|i am|i'm|im|name is|nice to|meet you|hello|hi|hey|good (evening|morning|afternoon)|thanks?|thank you|please|yes|sorry|what|help|bye|goodbye|dont|don't|know)\b/i;

// Finds the player's name, or null. `asked` is true when the person has just asked for it.
export function findName(text, asked = false) {
  let rest = spellOut(text).replace(/デス/g, 'です').replace(/’/g, "'");
  if (ENGLISH.test(rest)) return null;
  for (const phrase of PHRASES) rest = rest.replace(phrase, '|');

  for (let part of rest.split(/[|。、,.!！\n]+/)) {
    // Drop greetings with a typing slip in them, such as "hajimemashte".
    part = part.trim().split(/\s+/).filter((word) => !LONG_WORDS.some((w) => sameWord(word, w))).join(' ');
    if (!part || /[?？]|(です|ます)か$|\b(desu|masu)\s*ka$/i.test(part)) continue;
    const withoutLead = part.replace(LEAD, '').trim();
    let name = withoutLead.replace(ENDING, '').trim();
    const said = withoutLead !== part || name !== withoutLead; // a sentence, not only a word
    if (!said && (!asked || name.includes(' ') || name.length > 12)) continue;

    const honorific = /(?<=.)\s*(?:さん|-?\s?\bsan)$/i;
    const usedSan = honorific.test(name);
    name = name.replace(honorific, '').trim();
    if (!name || name.length > 24 || name.split(' ').length > 3) continue;
    if (!/^[\p{L}\p{M}ー・' -]+$/u.test(name) || NOT_A_NAME.test(name) || NOT_NAMES.includes(plain(name))) continue;
    return { name: /^[a-z]/.test(name) ? name.replace(/(^|[ -])[a-z]/g, (c) => c.toUpperCase()) : name, said, usedSan };
  }
  return null;
}

export function understand(text, asked = false) {
  return {
    greet: GREETINGS.some((g) => contains(text, g)) || contains(text, 'おはよう'),
    morning: contains(text, 'おはよう'),
    name: findName(text, asked),
    close: contains(text, 'よろしく') || contains(text, 'おねがいします'),
    thanks: contains(text, 'ありがとう'),
    english: ENGLISH.test(text.replace(/’/g, "'")),
  };
}

export function createIntroduction() {
  const done = new Set();
  let name = '', misses = 0;
  const step = () => ORDER.find((s) => !done.has(s)) ?? 'done';
  const romajiName = () => { const r = toRomaji(name); return r.charAt(0).toUpperCase() + r.slice(1); };

  // The words that lead on to whatever is still missing.
  function reply() {
    const now = step(), r = romajiName();
    if (now === 'greet') return line(`${name}さんですね。 はじめまして！`, `${r}-san desu ne. hajimemashite!`, `${r}, right? Nice to meet you!`, [withName(name, right), SAY.meet]);
    if (now === 'name') return line('はじめまして！ おなまえは？', 'hajimemashite! o-namae wa?', 'Nice to meet you! Your name?', [SAY.meet, SAY.name]);
    if (now === 'close') return line(`${name}さんですね。 どうぞ よろしく。`, `${r}-san desu ne. douzo yoroshiku.`, `${r}, right? Good to know you.`, [withName(name, right), SAY.yoroshiku]);
    return line(`こちらこそ、よろしく おねがいします、${name}さん！`, `kochira koso, yoroshiku onegai shimasu, ${r}-san!`, `Likewise, I look forward to knowing you, ${r}!`, [SAY.likewise, withName(name, call)]);
  }

  function take(meaning) {
    const before = done.size;
    const notes = [];
    if (meaning.greet && !done.has('greet')) {
      done.add('greet');
      if (meaning.morning) notes.push('おはよう (ohayou) is for mornings. In the evening, say こんばんは (konbanwa).');
    }
    if (meaning.name && !done.has('name')) {
      done.add('name');
      name = meaning.name.name;
      if (meaning.name.usedSan) notes.push('Leave さん (san) off your own name. It is for other people.');
      else if (!meaning.name.said) notes.push('Understood! Adding です (desu) after your name is more polite.');
    }
    // A polite finish only makes sense once they know who you are.
    if (meaning.close && done.has('name')) done.add('close');
    return done.size > before ? notes.join(' ') : null;
  }

  return {
    opening: OPENING,
    get step() { return step(); },
    get name() { return name; },
    get misses() { return misses; },
    get finished() { return ORDER.filter((s) => done.has(s)); },

    // `guesses` is what the player typed, or the browser's best guesses at what they said.
    // Uses the first guess that makes sense, and says which one that was.
    hear(guesses) {
      const list = [guesses].flat().map((g) => g.trim()).filter(Boolean);
      const asked = step() === 'name';
      for (const heard of list) {
        const note = take(understand(heard, asked));
        if (note !== null) { misses = 0; return { understood: true, heard, reply: reply(), note }; }
      }
      misses++;
      const heard = list[0] ?? '', meaning = understand(heard, asked);
      let answer = CONFUSED[(misses - 1) % CONFUSED.length], note = '';
      if (meaning.english) {
        answer = line('にほんごで おねがいします！', 'nihongo de onegai shimasu!', 'In Japanese, please!', [SAY.japanese]);
      } else if (meaning.close && !done.has('name')) {
        note = 'That is how you finish. There is something to say before it.';
      } else if (meaning.greet && done.has('greet')) {
        note = 'You have already greeted them. Try the next part.';
      } else if (meaning.thanks) {
        note = 'They heard your thank-you. Try the goal below.';
      }
      return { understood: false, heard, reply: answer, note };
    },

    // For when the name was heard wrongly.
    forgetName() {
      done.delete('name');
      done.delete('close');
      name = '';
      return line('すみません。 おなまえは？', 'sumimasen. o-namae wa?', 'Sorry. Your name?', [SAY.excuse, SAY.name]);
    },
  };
}
