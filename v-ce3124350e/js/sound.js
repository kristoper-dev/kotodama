// Music and footsteps: starts, stops and mixes them. The tune itself is in music.js.
// Everything goes quiet while the microphone listens, so voice input hears only the player.
import { makeRoom, playTune, TUNE_LENGTH } from './music.js';
import { SHRINE } from './layout.js';

const MUSIC_LEVEL = 0.6, STEP_LEVEL = 0.45;
const SAVED = 'kotodama-sound';

export function footstep(ctx, out, noise, when, gravel, effort) {
  const hiss = ctx.createBufferSource(), shape = ctx.createBiquadFilter(), gain = ctx.createGain();
  const length = gravel ? 0.17 : 0.09;
  hiss.buffer = noise;
  shape.type = 'bandpass';
  shape.frequency.value = (gravel ? 2100 : 620) * (0.88 + Math.random() * 0.24);
  shape.Q.value = gravel ? 0.6 : 0.9;
  gain.gain.setValueAtTime(0, when);
  gain.gain.linearRampToValueAtTime((gravel ? 0.5 : 0.9) * effort, when + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + length);
  hiss.connect(shape).connect(gain).connect(out);
  hiss.start(when, Math.random() * 0.5, length);
}

export function makeNoise(ctx) {
  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return noise;
}

export function createSound(player) {
  let on = true, listening = false, ctx = null, music, steps, room, noise, nextTune = 0;
  let stepsTaken = 0;
  try { on = localStorage.getItem(SAVED) !== 'off'; } catch { /* storage is blocked, so start with sound */ }

  function apply() {
    if (!ctx) return;
    const wanted = on && !listening && !document.hidden;
    (wanted ? ctx.resume() : ctx.suspend()).catch(() => { /* the next tap tries again */ });
  }

  // Browsers only allow sound after a press, so this is called from one.
  function begin() {
    if (!ctx && on) {
      const Context = globalThis.AudioContext ?? globalThis.webkitAudioContext;
      if (!Context) return;
      try { ctx = new Context(); } catch (error) { console.warn(error); return; }
      music = ctx.createGain();
      music.gain.value = MUSIC_LEVEL;
      music.connect(ctx.destination);
      room = makeRoom(ctx, music);
      steps = ctx.createGain();
      steps.gain.value = STEP_LEVEL;
      steps.connect(ctx.destination);
      noise = makeNoise(ctx);
      nextTune = ctx.currentTime + 0.6;
    }
    apply();
  }

  document.addEventListener('visibilitychange', apply);
  // Phones can stop the sound, for example after a call. The next touch brings it back.
  addEventListener('pointerup', () => { if (ctx && ctx.state !== 'running') apply(); });

  return {
    begin,
    get on() { return on; },
    get context() { return ctx; },
    toggle() {
      on = !on;
      try { localStorage.setItem(SAVED, on ? 'on' : 'off'); } catch { /* not remembered, still works */ }
      begin();
      return on;
    },
    setListening(value) { listening = value; apply(); },
    // The music steps back while someone talks.
    setTalking(value) { if (ctx) music.gain.setTargetAtTime(MUSIC_LEVEL * (value ? 0.25 : 1), ctx.currentTime, 0.12); },
    frame() {
      // A foot lands each time the legs reach their widest, as drawn in world/hero.js.
      const count = Math.floor(player.stride / Math.PI - 0.5);
      const landed = count !== stepsTaken;
      stepsTaken = count;
      if (ctx?.state !== 'running') return;
      if (landed && player.pace > 0.15) footstep(ctx, steps, noise, ctx.currentTime, player.position.z < SHRINE.south, Math.min(1, 0.55 + player.pace * 0.25));
      if (ctx.currentTime > nextTune - 1) {
        nextTune = Math.max(nextTune, ctx.currentTime + 0.1);
        playTune(ctx, room, nextTune);
        nextTune += TUNE_LENGTH;
      }
    },
  };
}
