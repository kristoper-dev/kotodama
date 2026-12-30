// The ten hiragana to write, and the words they come from. Pure text, no page code.
// Every word is one the player already meets: two signs, and the station question at the shrine.
// The Japanese here is AI-written. Its check status is in docs/ROADMAP.md. The stroke shapes are in strokes.js.
export const WORDS = [
  { kana: 'ことのは', romaji: 'kotonoha', english: 'words', from: 'It is on the shrine gate.', sounds: ['ko', 'to', 'no', 'ha'] },
  { kana: 'よりみち', romaji: 'yorimichi', english: 'stopping off on the way', from: 'It is on the café sign.', sounds: ['yo', 'ri', 'mi', 'chi'] },
  { kana: 'えき', romaji: 'eki', english: 'station', from: 'You ask the way to it at the shrine.', sounds: ['e', 'ki'] },
];

// In the order they are offered. After the last letter of a word, the whole word has been written.
export const LETTERS = WORDS.flatMap((word) => [...word.kana].map((kana, i) => ({ kana, sound: word.sounds[i], word, last: i === word.sounds.length - 1 })));

export const spoken = (text) => `${text}。`; // how the recordings in voice/letters.json are named
export const LETTER_LINES = [...LETTERS.map(({ kana }) => spoken(kana)), ...WORDS.map(({ kana }) => spoken(kana))];
