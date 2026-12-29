// The background tune, written as notes and played by the browser. No recordings, so no licence is needed.
// A slow, quiet tune on five notes (G A B D E), with soft held chords underneath.
const BEAT = 60 / 66; // seconds
const BARS = 16;
export const TUNE_LENGTH = BARS * 4 * BEAT;

const pitch = (midi) => 440 * 2 ** ((midi - 69) / 12);

// One chord for every two bars, low to high.
const CHORDS = [[43, 59, 62], [40, 55, 59], [48, 55, 64], [50, 57, 62], [43, 59, 62], [40, 55, 59], [48, 55, 62], [50, 57, 62]];
// [beat, note]. The gaps are part of the tune.
const MELODY = [
  [0, 74], [1.5, 76], [2, 79], [5, 76], [6, 74], [8, 71], [9.5, 74], [10, 76], [13, 74],
  [16, 79], [17.5, 81], [18, 83], [21, 81], [22, 79], [24, 76], [26, 74], [28, 69],
  [32, 71], [33.5, 74], [34, 76], [37, 79], [38, 76], [40, 74], [42, 71], [43, 69], [45, 71],
  [48, 76], [49.5, 79], [50, 81], [53, 79], [54, 76], [56, 74], [57.5, 71], [58, 69], [60, 67],
];

function pluck(ctx, out, when, midi, loudness) {
  for (const [times, level, length] of [[1, 1, 2.6], [2, 0.28, 1.1], [3, 0.1, 0.5]]) {
    const tone = ctx.createOscillator(), gain = ctx.createGain();
    tone.type = times === 1 ? 'triangle' : 'sine';
    tone.frequency.value = pitch(midi) * times;
    gain.gain.setValueAtTime(0, when);
    gain.gain.linearRampToValueAtTime(loudness * level, when + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + length);
    tone.connect(gain).connect(out);
    tone.start(when);
    tone.stop(when + length);
  }
}

function hold(ctx, out, when, midi, length) {
  const tone = ctx.createOscillator(), gain = ctx.createGain();
  tone.frequency.value = pitch(midi);
  tone.type = 'triangle';
  gain.gain.setValueAtTime(0, when);
  gain.gain.linearRampToValueAtTime(0.13, when + length * 0.35);
  gain.gain.linearRampToValueAtTime(0, when + length + 1.2);
  tone.connect(gain).connect(out);
  tone.start(when);
  tone.stop(when + length + 1.2);
}

// Sets up the echo and tone once. Returns where the notes should go.
export function makeRoom(ctx, out) {
  const soft = ctx.createBiquadFilter(), echo = ctx.createDelay(2), again = ctx.createGain(), wet = ctx.createGain();
  soft.type = 'lowpass';
  soft.frequency.value = 2600; // phone speakers need some brightness
  echo.delayTime.value = BEAT * 0.75;
  again.gain.value = 0.32;
  wet.gain.value = 0.3;
  soft.connect(out);
  soft.connect(echo).connect(again).connect(echo);
  echo.connect(wet).connect(out);
  return soft;
}

// Plays the tune once, starting at `when`.
export function playTune(ctx, room, when) {
  CHORDS.forEach((chord, i) => chord.forEach((midi) => hold(ctx, room, when + i * 8 * BEAT, midi, 8 * BEAT)));
  MELODY.forEach(([beat, midi], i) => pluck(ctx, room, when + beat * BEAT, midi, i % 3 ? 0.3 : 0.38));
}
