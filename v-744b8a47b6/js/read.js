// Reading signs: finds the sign you look or point at, offers to read it, and runs the practice panel.
// What the signs say and which answers count is in signs-to-read.js.
import * as THREE from './three.js';
import { SIGNS, written, readsRight } from './signs-to-read.js';
import { signId, wordId } from './abilities.js';
import { createVoice } from './voice.js';
import { keepAboveKeyboard, tiltAbove, shortWay, isTouch } from './panel.js';

const FURTHEST = 11; // metres from the player
const AIM = 0.17; // radians: how close to the middle of the view a sign must be
const TAP_SLOP = 8; // pixels a finger may slip and still count as a tap

const $ = (id) => document.getElementById(id);
const show = (el, text) => { el.textContent = text; el.hidden = !text; };

export function createReading({ game, sound, progress, canOffer, onChange }) {
  const { player, view, motion, camera, signs, canvas } = game;
  const panel = $('read'), offer = $('read-offer'), input = $('read-input'), mic = $('read-mic'), hintButton = $('read-hint'), next = $('read-next');
  let target = null; // the sign being offered
  let reading = null; // { sign, words, index, shown, misses, solved }, and for the whole sign: { helped, wrong }
  let before = null, turning = false, mouse = null, press = null;

  const voice = createVoice({
    onState(listening) {
      sound.setListening(listening);
      mic.setAttribute('aria-pressed', listening);
      mic.textContent = listening ? 'Listening… press when done' : 'Speak';
    },
    onPartial: (text) => show($('read-heard'), `Hearing: ${text}`),
    onHeard: (guesses) => answer(guesses),
    onProblem(message, reason) {
      show($('read-heard'), '');
      show($('read-note'), reason ? `${message} You can type instead. (Browser says: ${reason})` : message);
    },
  });

  // --- Finding the sign ---
  const ray = new THREE.Raycaster();
  const local = new THREE.Vector3(), toSign = new THREE.Vector3(), forward = new THREE.Vector3(), plane = new THREE.Plane(), normal = new THREE.Vector3();
  const playerSpot = new THREE.Vector3();

  const inReach = (point) => point.distanceTo(playerSpot.set(player.position.x, 1.5, player.position.z)) <= FURTHEST;
  const inFront = (sign) => {
    normal.set(0, 0, 1).applyQuaternion(sign.mesh.quaternion);
    return normal.dot(toSign.copy(camera.position).sub(sign.mesh.position)) > 0.15;
  };

  // The sign exactly under a place on the screen, given as -1 to 1 each way.
  function signUnder(place) {
    ray.setFromCamera(place, camera);
    for (const hit of ray.intersectObjects(signs.map((s) => s.mesh))) {
      const sign = signs.find((s) => s.mesh === hit.object);
      if (inFront(sign) && inReach(hit.point)) return sign;
    }
    return null;
  }

  // The sign nearest the middle of the view.
  function signAhead() {
    camera.getWorldDirection(forward);
    ray.set(camera.position, forward);
    let best = null, bestAngle = AIM;
    for (const sign of signs) {
      if (!inFront(sign)) continue;
      plane.setFromNormalAndCoplanarPoint(normal, sign.mesh.position);
      if (!ray.ray.intersectPlane(plane, local)) local.copy(sign.mesh.position);
      sign.mesh.worldToLocal(local); // then the nearest spot on the sign itself
      local.set(Math.max(-sign.w / 2, Math.min(sign.w / 2, local.x)), Math.max(-sign.h / 2, Math.min(sign.h / 2, local.y)), 0);
      sign.mesh.localToWorld(local);
      if (!inReach(local)) continue;
      const angle = toSign.copy(local).sub(camera.position).angleTo(forward);
      if (angle < bestAngle) { best = sign; bestAngle = angle; }
    }
    return best;
  }

  const placeOf = (e) => {
    const box = canvas.getBoundingClientRect();
    return new THREE.Vector2(((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2);
  };
  canvas.addEventListener('pointermove', (e) => { mouse = e.pointerType === 'mouse' ? placeOf(e) : null; });
  canvas.addEventListener('pointerleave', () => { mouse = null; });
  canvas.addEventListener('pointerdown', (e) => { press = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
  // Clicking or tapping the sign itself also works.
  canvas.addEventListener('pointerup', (e) => {
    const still = press?.id === e.pointerId && Math.hypot(e.clientX - press.x, e.clientY - press.y) < TAP_SLOP;
    press = null;
    if (!still || reading || !canOffer()) return;
    const sign = signUnder(placeOf(e));
    if (sign) open(sign);
  });

  function setTarget(sign) {
    if (sign === target) return;
    target = sign;
    offer.hidden = !sign;
    if (!sign) return;
    $('read-offer-word').textContent = SIGNS[sign.id].map(written).join(' ');
    $('read-offer-verb').textContent = progress.get(signId(sign.id)) ? 'Read again' : 'Read';
  }

  // --- The panel ---
  const word = () => reading.words[reading.index];

  function draw() {
    const { sounds, english, note, romaji } = word();
    $('read-word').replaceChildren(...sounds.map(([kana, sound], i) => {
      const tile = document.createElement('span'), jp = document.createElement('span'), say = document.createElement('span');
      const known = reading.solved || i < reading.shown;
      tile.className = known ? 'tile known' : 'tile';
      jp.className = 'jp'; jp.lang = 'ja'; jp.textContent = kana;
      say.className = 'say'; say.textContent = known ? sound : '?';
      tile.append(jp, say);
      return tile;
    }));
    const many = reading.words.length > 1;
    $('read-count').textContent = many ? `Word ${reading.index + 1} of ${reading.words.length}` : 'Read the sign';
    $('read-goal').textContent = reading.solved ? `${romaji}: ${english}` : 'How does it sound?';
    show($('read-about'), reading.solved ? note : '');
    $('read-form').hidden = hintButton.hidden = $('read-answer').hidden = reading.solved;
    mic.hidden = reading.solved || !voice.supported;
    $('read-mic-note').hidden = mic.hidden;
    next.hidden = !reading.solved;
    next.textContent = reading.index + 1 < reading.words.length ? 'Next word' : 'Done';
  }

  function startWord(index) {
    voice.cancel();
    Object.assign(reading, { index, shown: 0, misses: 0, solved: false });
    input.value = '';
    show($('read-heard'), '');
    show($('read-note'), '');
    draw();
    (isTouch() ? panel : input).focus({ preventScroll: true });
  }

  function solve(message, answerShown = false) {
    voice.cancel();
    reading.solved = true;
    const helped = answerShown || reading.shown > 0;
    reading.helped ||= helped;
    reading.wrong += reading.misses;
    progress.record(wordId(word()), { helped, wrong: reading.misses });
    if (reading.index + 1 === reading.words.length) progress.record(signId(reading.sign.id), { helped: reading.helped, wrong: reading.wrong });
    show($('read-note'), message);
    draw();
    input.blur();
    next.focus({ preventScroll: true });
  }

  function answer(guesses) {
    const heard = [guesses].flat()[0]?.trim();
    if (!reading || reading.solved || !heard) return;
    show($('read-heard'), `You said: ${heard}`);
    if (readsRight(word(), guesses)) { solve('✓ That is right!'); return; }
    reading.misses += 1;
    show($('read-note'), 'Not quite. Try again, or press Hint for the next sound.');
    input.select();
  }

  function hint() {
    voice.cancel();
    reading.shown += 1;
    if (reading.shown >= word().sounds.length) solve('That is every sound. Try saying it aloud.');
    else draw();
  }

  function open(sign) {
    if (reading || !sign) return;
    before = { following: view.following, pitch: player.pitch };
    view.setFollowing(false);
    setTarget(null);
    reading = { sign, words: SIGNS[sign.id], helped: false, wrong: 0 };
    panel.hidden = false;
    turning = true;
    onChange(true);
    startWord(0);
    fitKeyboard();
  }

  function close() {
    if (!reading) return;
    voice.cancel();
    reading = null;
    panel.hidden = true;
    turning = false;
    view.setFollowing(before.following);
    player.pitch = before.pitch;
    input.blur();
    onChange(false);
  }

  const fitKeyboard = keepAboveKeyboard(panel);
  new ResizeObserver(() => { if (reading) turning = true; }).observe(panel);
  panel.tabIndex = -1;

  offer.addEventListener('click', () => open(target));
  $('read-leave').addEventListener('click', close);
  $('read-answer').addEventListener('click', () => solve('Try saying it aloud.', true));
  hintButton.addEventListener('click', hint);
  next.addEventListener('click', () => {
    if (reading.index + 1 < reading.words.length) startWord(reading.index + 1);
    else close();
  });
  $('read-form').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!input.value.trim()) return;
    voice.cancel();
    answer(input.value);
  });
  // Enter while choosing kanji on a Japanese keyboard must not send the answer.
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.isComposing || e.keyCode === 229)) e.preventDefault();
  });
  mic.addEventListener('click', () => {
    if (voice.listening) { voice.stop(); return; }
    show($('read-heard'), '');
    show($('read-note'), '');
    voice.start();
  });
  addEventListener('keydown', (e) => {
    if (e.repeat || e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape' && reading) close();
    else if (e.code === 'KeyR' && !reading && target) { e.preventDefault(); open(target); }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) voice.cancel(); });

  game.onFrame((dt) => {
    if (!reading) {
      setTarget(canOffer() ? (mouse && signUnder(mouse)) || signAhead() : null);
      return;
    }
    if (!turning) return;
    // Turn to face the sign.
    const { position } = reading.sign.mesh;
    const dx = position.x - player.position.x, dz = position.z - player.position.z;
    const ease = motion.reduced ? 1 : 1 - Math.exp(-dt * 7);
    const turn = shortWay(Math.atan2(-dx, -dz) - player.yaw);
    const tilt = tiltAbove(panel, camera, position.y, Math.hypot(dx, dz)) - player.pitch;
    player.yaw += turn * ease;
    player.pitch += tilt * ease;
    player.heading = player.yaw;
    if (Math.max(Math.abs(turn), Math.abs(tilt)) < 0.002) turning = false;
  });

  return { close, get isOpen() { return reading !== null; } };
}
