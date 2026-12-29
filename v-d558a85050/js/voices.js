// Who speaks with which VOICEVOX voice. Women get a woman's voice and men a man's voice.
// Every voice in use must be credited on the start card (tools/check_voices.mjs checks this).
export const VOICES = {
  metan: { name: 'Shikoku Metan', credit: 'VOICEVOX:四国めたん', kind: 'woman', speaker: 2 },
  himari: { name: 'Meimei Himari', credit: 'VOICEVOX:冥鳴ひまり', kind: 'woman', speaker: 14 },
  akashi: { name: 'Suzumatsu Akashi', credit: 'VOICEVOX:雀松朱司', kind: 'man', speaker: 52 },
  ryusei: { name: 'Aoyama Ryusei', credit: 'VOICEVOX:青山龍星', kind: 'man', speaker: 13 },
  takehiro: { name: 'Kurono Takehiro', credit: 'VOICEVOX:玄野武宏', kind: 'man', speaker: 11 },
};

// `file` is the recordings in voice/. The people without one do not speak until item G4.
export const CAST = {
  'cafe-person': { voice: 'metan', file: 'cafe' },
  answers: { voice: 'ryusei', file: 'answers' }, // the hints, for the player to copy
  'store-person': { voice: 'akashi' },
  'shrine-person': { voice: 'himari' },
};
// Free for the next man who appears: takehiro.
