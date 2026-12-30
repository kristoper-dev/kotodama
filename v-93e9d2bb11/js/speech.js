// Plays recorded voices from the files in voice/. Knows nothing about the quest.
// The recordings were made with VOICEVOX. The credits on the start card are required.
const GAP = 0.1; // seconds between two recordings

// onTalking(true or false) lets the music step back.
export function createSpeech({ onTalking }) {
  let ctx = null, out, meter, wave, playing = [], turn = 0, talking = false;
  const ready = new Map(); // recordings already unpacked
  const files = new Map();

  // Fetches a voice file once. `file` is its name, such as 'cafe'.
  function load(file) {
    if (!files.has(file)) {
      files.set(file, fetch(new URL(`../voice/${file}.json`, import.meta.url))
        .then((r) => { if (!r.ok) throw new Error(`Voice file: ${r.status}`); return r.json(); })
        .catch((error) => { console.warn(error); files.delete(file); return {}; })); // no voice this time, but the words are still on screen
    }
    return files.get(file);
  }

  // Browsers only allow sound after a press, so this is first called from one.
  function begin() {
    if (!ctx) {
      const Context = globalThis.AudioContext ?? globalThis.webkitAudioContext;
      if (!Context) return;
      try { ctx = new Context(); } catch (error) { console.warn(error); return; }
      out = ctx.createGain();
      meter = ctx.createAnalyser();
      meter.fftSize = 512;
      wave = new Uint8Array(meter.fftSize);
      out.connect(meter).connect(ctx.destination);
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => { /* the next press tries again */ });
  }

  function setTalking(value) {
    if (talking !== value) { talking = value; onTalking(value); }
  }

  async function unpack(file, text) {
    const key = `${file}/${text}`;
    if (!ready.has(key)) {
      const packed = (await load(file))[text];
      if (!packed) return null;
      const bytes = Uint8Array.from(atob(packed), (c) => c.charCodeAt(0));
      ready.set(key, await ctx.decodeAudioData(bytes.buffer));
    }
    return ready.get(key);
  }

  function stop() {
    turn++;
    for (const source of playing) { source.onended = null; source.stop(); }
    playing = [];
    setTalking(false);
  }

  // Says the recordings in that file, in order. Any that are missing are skipped.
  async function speak(file, texts) {
    stop();
    begin();
    if (!ctx || !texts?.length) return;
    const mine = turn;
    let sounds;
    try { sounds = (await Promise.all(texts.map((text) => unpack(file, text)))).filter(Boolean); } catch (error) { console.warn(error); return; }
    if (mine !== turn || !sounds.length) return; // something else was said, or the talk ended
    let when = ctx.currentTime + 0.05;
    playing = sounds.map((buffer) => {
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(out);
      source.start(when);
      when += buffer.duration + GAP;
      return source;
    });
    playing.at(-1).onended = () => { playing = []; setTalking(false); };
    setTalking(true);
  }

  return {
    begin, load, speak, stop,
    get talking() { return talking; },
    get context() { return ctx; },
    // How loud the voice is right now, 0 to 1, for moving the mouth.
    level() {
      if (!talking) return 0;
      meter.getByteTimeDomainData(wave);
      let peak = 0;
      for (const v of wave) peak = Math.max(peak, Math.abs(v - 128));
      return Math.min(1, peak / 110);
    },
  };
}
