// Building kanji at the shrine: choose a word, put its parts together in 3D, then say the word.
// The kanji and their rules are in kanji.js, and the 3D parts in world/kanji-stand.js.
import * as THREE from './three.js';
import { KANJI, PARTS, place, placeNote, written } from './kanji.js';
import { spoken } from './letters.js';
import { readsRight } from './signs-to-read.js';
import { kanjiId } from './abilities.js';
import { CAST } from './voices.js';
import { createVoice } from './voice.js';
import { SPOTS } from './layout.js';
import { drawTiles, filmAbove, isTouch, keepAboveKeyboard } from './panel.js';
import { makeKanjiStand, WORK } from './world/kanji-stand.js';

const HELP_AFTER = 2; // wrong tries before a hint comes by itself
const TAP_SLOP = 8; // pixels a finger may slip and still count as a tap
const PLACE = SPOTS.build;

const $ = (id) => document.getElementById(id);
const show = (el, text) => { el.textContent = text; el.hidden = !text; };

export function createBuilding({ game, sound, speech, progress, onChange }) {
  const { view, camera, scene, canvas, motion, onFrame } = game;
  const panel = $('build'), input = $('build-input'), mic = $('build-mic'), next = $('build-next');
  const stand = makeKanjiStand(scene, PLACE);
  let open = false;
  let work = null; // { item, stage: build, say or done, placed, known, misses, wrong, helped }
  let drag = null; // { id, part, startX, startY, moved, at }

  const isBuilt = ({ kanji }) => progress.get(kanjiId(kanji)) !== null;
  const say = () => speech.speak(CAST.letters.file, [spoken(written(work.item))]);

  const voice = createVoice({
    onState(listening) {
      sound.setListening(listening);
      mic.setAttribute('aria-pressed', listening);
      mic.textContent = listening ? 'Listening… press when done' : 'Speak';
    },
    onPartial: (text) => show($('build-heard'), `Hearing: ${text}`),
    onHeard: (guesses) => answer(guesses),
    onProblem(message, reason) {
      show($('build-heard'), '');
      show($('build-note'), reason ? `${message} You can type instead. (Browser says: ${reason})` : message);
    },
  });

  // --- Choosing a word ---
  function choose() {
    voice.cancel();
    speech.stop();
    work = null;
    stand.end();
    refresh();
    const first = KANJI.find((item) => !isBuilt(item));
    $('build-words').replaceChildren(...KANJI.map((item) => {
      const key = document.createElement('button'), jp = document.createElement('span'), about = document.createElement('span');
      key.type = 'button';
      key.className = item === first ? 'first' : 'quiet';
      jp.lang = 'ja';
      jp.textContent = isBuilt(item) ? written(item) : item.kana;
      about.className = 'detail';
      about.textContent = `${item.word.romaji}: ${item.word.english}${isBuilt(item) ? '. Built before' : ''}`;
      key.append(jp, about);
      key.addEventListener('click', () => begin(item));
      return key;
    }));
    $('build-title').textContent = 'Build kanji';
    $('build-choose').hidden = false;
    $('build-main').hidden = true;
    aim();
    panel.focus({ preventScroll: true });
  }

  // --- Putting the parts together ---
  function begin(item) {
    voice.cancel();
    work = { item, stage: 'build', placed: [false, false], known: 0, misses: 0, wrong: 0, helped: false };
    stand.begin(item);
    $('build-choose').hidden = true;
    $('build-main').hidden = false;
    input.value = '';
    show($('build-heard'), '');
    show($('build-note'), '');
    draw();
    aim();
    panel.scrollTop = 0;
    panel.focus({ preventScroll: true });
    if (sound.on) say();
  }

  function draw() {
    const { item, stage, known } = work, { word, kanji } = item, building = stage === 'build', saying = stage === 'say', done = stage === 'done';
    $('build-title').textContent = `Kanji ${KANJI.indexOf(item) + 1} of ${KANJI.length}`;
    $('build-tiles').hidden = building;
    if (!building) drawTiles($('build-tiles'), word.sounds, done ? word.sounds.length : known);
    $('build-ask').hidden = !building;
    $('build-kana').textContent = item.kana;
    $('build-means').textContent = `${word.romaji}: ${word.english}`;
    $('build-goal').textContent = building ? `Put two parts in the frame to make “${item.english}”.` : saying ? 'What was the word? Say it.' : `${word.romaji}: ${word.english}`;
    show($('build-about'), building ? '' : saying ? `${kanji} means ${item.english}. ${item.idea}` : `A way to remember it: ${item.idea[0].toLowerCase()}${item.idea.slice(1)} ${item.fit}`);
    $('build-parts').hidden = !building;
    $('build-form').hidden = !saying;
    mic.hidden = !saying || !voice.supported;
    $('build-mic-note').hidden = mic.hidden;
    $('build-hear').hidden = saying; // it would give the answer away
    $('build-hint').hidden = $('build-show').hidden = done;
    $('build-show').textContent = building ? 'Show me' : 'Show answer';
    next.hidden = $('build-again').hidden = !done;
    next.textContent = KANJI.some((other) => !isBuilt(other)) ? 'Next kanji' : 'Done';
  }

  // `side` is where it was dropped, or null when the part was only tapped.
  function use(part, side = null, from = null) {
    if (work?.stage !== 'build') return;
    const { item } = work, result = place(item, work.placed, part, side);
    if (!result.ok) {
      work.misses++;
      work.wrong++;
      show($('build-note'), placeNote(item, result, part));
      if (work.misses >= HELP_AFTER) hint(true);
      return;
    }
    stand.put(part, result.side, from, motion.reduced);
    work.placed = result.placed;
    work.misses = 0;
    show($('build-note'), placeNote(item, result, part));
    if (result.done) startSaying();
  }

  function startSaying() {
    Object.assign(work, { stage: 'say', misses: 0 });
    speech.stop();
    show($('build-note'), `✓ You built ${work.item.kanji}!`);
    draw();
    (isTouch() ? panel : mic.hidden ? input : mic).focus({ preventScroll: true });
  }

  // --- Saying the word ---
  function answer(guesses) {
    const heard = [guesses].flat()[0]?.trim();
    if (work?.stage !== 'say' || !heard) return;
    show($('build-heard'), `You said: ${heard}`);
    if (readsRight(work.item.word, guesses)) { finish('✓ That is right! The word lights it up.'); return; }
    work.misses++;
    work.wrong++;
    show($('build-note'), 'Not quite. Try again, or press Hint.');
    input.select();
  }

  function finish(message) {
    voice.cancel();
    const { item, helped, wrong } = work;
    work.stage = 'done';
    progress.record(kanjiId(item.kanji), { helped, wrong });
    stand.light();
    show($('build-note'), message);
    draw();
    input.blur();
    if (sound.on) say();
    next.focus({ preventScroll: true });
  }

  function hint(keepNote = false) {
    voice.cancel();
    work.helped = true;
    const { item, placed, stage } = work;
    if (stage === 'build') {
      stand.hint(placed[0] ? 1 : 0);
      const idea = `Think of it like this: ${item.idea[0].toLowerCase()}${item.idea.slice(1)}`;
      show($('build-note'), keepNote ? `${$('build-note').textContent} ${idea}` : idea);
      return;
    }
    work.known++;
    if (work.known >= item.word.sounds.length) finish('That is every sound. Try saying it aloud.');
    else draw();
  }

  function showMe() {
    work.helped = true;
    if (work.stage === 'say') { finish('Try saying it aloud.'); return; }
    work.item.parts.forEach((part, side) => { if (!work.placed[side]) stand.put(part, side, null, motion.reduced); });
    work.placed = [true, true];
    startSaying();
    show($('build-note'), `This is ${work.item.kanji}.`);
  }

  // --- Dragging parts in the town ---
  const ray = new THREE.Raycaster(), hit = new THREE.Vector3(), spot = new THREE.Vector2();
  function onStand(e) {
    const box = canvas.getBoundingClientRect();
    ray.setFromCamera(spot.set(((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2), camera);
    return ray.ray.intersectPlane(stand.sheet, hit) ? stand.toStand(hit) : null;
  }
  function letGo() { drag = null; stand.hold(null); }

  canvas.addEventListener('pointerdown', (e) => {
    if (work?.stage !== 'build' || drag || e.button !== 0) return;
    const at = onStand(e), part = at && stand.looseAt(at);
    if (!part) return;
    drag = { id: e.pointerId, part, startX: e.clientX, startY: e.clientY, moved: false, at };
    try { canvas.setPointerCapture(e.pointerId); } catch { /* it still works inside the picture */ }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) { if (work?.stage === 'build' && e.pointerType === 'mouse') { const at = onStand(e); canvas.style.cursor = at && stand.looseAt(at) ? 'grab' : ''; } return; }
    if (e.pointerId !== drag.id) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) < TAP_SLOP) return;
    drag.moved = true;
    drag.at = onStand(e) ?? drag.at;
    stand.hold(drag.part, drag.at);
  });
  canvas.addEventListener('pointerup', (e) => {
    if (e.pointerId !== drag?.id) return;
    const { part, moved, at } = drag;
    letGo();
    if (!moved) { use(part); return; }
    const side = stand.sideAt(at);
    if (side === null) show($('build-note'), 'Drop it inside the frame, on the left or the right.');
    else use(part, side, at);
  });
  canvas.addEventListener('pointercancel', (e) => { if (e.pointerId === drag?.id) letGo(); });

  // --- The stand in the town ---
  function refresh() { stand.show(KANJI.filter(isBuilt).map((item) => item.kanji)); }
  function aim() { if (open) view.setFilm(filmAbove(panel, camera, { x: PLACE.x, z: PLACE.z, yaw: 0, ...WORK })); }
  let since = 0;
  onFrame((dt) => { stand.frame(dt); since += dt; if (since > 0.5) { since = 0; refresh(); } }); // also after "Start over"
  refresh();

  function start() {
    if (open) return;
    open = true;
    speech.load(CAST.letters.file);
    panel.hidden = false;
    onChange(true);
    choose();
  }
  function close() {
    if (!open) return;
    open = false;
    voice.cancel();
    speech.stop();
    letGo();
    work = null;
    canvas.style.cursor = '';
    stand.end();
    refresh();
    input.blur();
    panel.hidden = true;
    view.setFilm(null);
    onChange(false);
  }
  function goOn() {
    const at = KANJI.indexOf(work.item), order = [...KANJI.slice(at + 1), ...KANJI.slice(0, at + 1)], found = order.find((item) => !isBuilt(item));
    if (found) begin(found); else close();
  }

  for (const [part, { english }] of Object.entries(PARTS)) {
    const key = document.createElement('button'), jp = document.createElement('span'), about = document.createElement('span');
    key.type = 'button';
    key.className = 'quiet';
    jp.lang = 'ja';
    jp.textContent = part;
    about.className = 'detail';
    about.textContent = english;
    key.append(jp, about);
    key.addEventListener('click', () => use(part));
    $('build-parts').append(key);
  }

  panel.tabIndex = -1;
  const fitKeyboard = keepAboveKeyboard(panel);
  new ResizeObserver(() => { fitKeyboard(); aim(); }).observe(panel);
  addEventListener('resize', aim);
  $('build-leave').addEventListener('click', close);
  $('build-hear').addEventListener('click', say); // works with the sound off too
  $('build-hint').addEventListener('click', () => hint());
  $('build-show').addEventListener('click', showMe);
  $('build-again').addEventListener('click', choose);
  next.addEventListener('click', goOn);
  $('build-form').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!input.value.trim()) return;
    voice.cancel();
    answer(input.value);
  });
  // Enter while choosing kanji on a Japanese keyboard must not send the answer.
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.isComposing || e.keyCode === 229)) e.preventDefault(); });
  mic.addEventListener('click', () => {
    if (voice.listening) { voice.stop(); return; }
    speech.stop();
    show($('build-heard'), '');
    show($('build-note'), '');
    voice.start();
  });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && open && !e.repeat && !e.isComposing) close(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) voice.cancel(); });

  return { open: start, close, get isOpen() { return open; } };
}
