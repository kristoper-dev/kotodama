// Who speaks with which VOICEVOX voice. Women get a woman's voice and men a man's voice.
// Every voice in use must be credited on the start card (tools/check_voices.mjs checks this).
export const VOICES = {
  metan: { name: 'Shikoku Metan', credit: 'VOICEVOX:四国めたん', kind: 'woman', speaker: 2 },
  himari: { name: 'Meimei Himari', credit: 'VOICEVOX:冥鳴ひまり', kind: 'woman', speaker: 14 },
  akashi: { name: 'Suzumatsu Akashi', credit: 'VOICEVOX:雀松朱司', kind: 'man', speaker: 52 },
  ryusei: { name: 'Aoyama Ryusei', credit: 'VOICEVOX:青山龍星', kind: 'man', speaker: 13 },
  takehiro: { name: 'Kurono Takehiro', credit: 'VOICEVOX:玄野武宏', kind: 'man', speaker: 11 },
};

// `file` is the recordings in voice/. `where` and `roles` are words for the page.
export const CAST = {
  'cafe-person': { voice: 'metan', file: 'cafe', where: 'at the café', roles: { customer: 'Be the customer', staff: 'Be the café person' } },
  answers: { voice: 'ryusei', file: 'answers' }, // the hints, for the player to copy, and the customer when roles are swapped
  letters: { voice: 'himari', file: 'letters' }, // the sounds at the writing board and the words at the kanji stand
  'store-person': { voice: 'akashi', file: 'store', where: 'at the store', roles: { customer: 'Be the customer', staff: 'Be the store person' } },
  'shrine-person': { voice: 'himari', file: 'shrine', where: 'at the shrine', roles: { customer: 'Be the visitor', staff: 'Be the shrine person' } },
};
// Free for the next man who appears: takehiro.
