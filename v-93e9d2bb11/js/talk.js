// Talking to someone: the offer when you are close, the panel, and turning to face each other.
// What is understood and answered is decided in quest-introduce.js.
import { createIntroduction, findName, hintFor, STEPS } from './quest-introduce.js';
import { INTRODUCE } from './abilities.js';
import { CAST } from './voices.js';
import { createVoice, NOT_HEARD } from './voice.js';
import { keepAboveKeyboard, tiltAbove, shortWay, isTouch } from './panel.js';

const PERSON = 'cafe-person';
const NEAR = 2.3; // metres
const FACE_HEIGHT = 1.55; // of the person, above the ground they stand on
const STEP_NAMES = { greet: 'Greet', name: 'Name', close: 'Finish' };
const VOICE_NOTE = 'Speak: your browser may send your voice to its maker to turn it into text.';
const KEYBOARD_TIP = 'You can still speak: tap the typing box, choose a Japanese keyboard, and use the microphone on the keyboard.';
const NO_VOICE_NOTE = 'This browser has no voice input, so type your answer.';

const $ = (id) => document.getElementById(id);
const show = (el, text) => { el.textContent = text; el.hidden = !text; };

export function createTalk({ game, sound, speech, progress, canOffer, onChange }) {
  const { player, view, motion, renderer, camera } = game;
  const person = game.people.find((p) => p.name === PERSON);
  const restingYaw = person.rotation.y, mouth = person.getObjectByName('mouth');
  let current = null; // the line on screen
  let answering = false; // the voice is saying the player's answer, not the person's line
  let lastName = ''; // from earlier in this visit, so the hint can use it
  const panel = $('talk'), offer = $('talk-offer'), input = $('talk-input'), mic = $('talk-mic'), hint = $('talk-hint'), hintButton = $('talk-hint-button');
  let helped = false, wrong = 0; // for the saved progress
  let quest = null, before = null, turning = false;

  const voice = createVoice({
    onState(listening) {
      if (listening) speech.stop();
      sound.setListening(listening);
      mic.setAttribute('aria-pressed', listening);
      mic.textContent = listening ? 'Listening… press when done' : 'Speak';
    },
    onPartial: (text) => show($('talk-heard'), `Hearing: ${text}`),
    onHeard: (guesses) => answer(guesses),
    onProblem(message, reason) {
      show($('talk-heard'), '');
      const tip = message === NOT_HEARD ? '' : isTouch() ? KEYBOARD_TIP : reason && 'Try again, or type.';
      show($('talk-note'), [message, tip, reason && `(Browser says: ${reason})`].filter(Boolean).join(' '));
    },
  });
  mic.hidden = !voice.supported;
  $('talk-mic-note').textContent = voice.supported ? VOICE_NOTE : NO_VOICE_NOTE;

  function showLine(line) {
    const { jp, romaji, english } = current = line;
    $('talk-jp').textContent = jp;
    $('talk-romaji').textContent = romaji;
    $('talk-english').textContent = english;
    if (sound.on) sayTheirs();
  }

  function sayTheirs() { answering = false; speech.speak(CAST[PERSON].file, current.say); }

  // The answer for this step, with the player's name if they have typed or said it.
  function fillHint() {
    const answer = hintFor(quest.step, findName(input.value, true)?.name ?? lastName);
    for (const part of ['jp', 'romaji', 'english']) hint.querySelector(`.${part}`).textContent = answer[part];
    return answer;
  }

  function sayAnswer() {
    voice.cancel();
    answering = true;
    speech.speak(CAST.answers.file, fillHint().say);
  }

  function showHint(open) {
    if (open) helped = true;
    hint.hidden = !open;
    hintButton.setAttribute('aria-expanded', open);
    hintButton.textContent = open ? 'Hide hint' : 'Hint';
  }

  function showStep() {
    const done = quest.step === 'done';
    $('talk-steps').replaceChildren(...Object.entries(STEP_NAMES).map(([id, name]) => {
      const item = document.createElement('li');
      const finished = quest.finished.includes(id);
      item.textContent = finished ? `✓ ${name}` : name;
      if (id === quest.step) item.setAttribute('aria-current', 'step');
      return item;
    }));
    $('talk-goal').textContent = done ? 'You introduced yourself in Japanese!' : `Goal: ${STEPS[quest.step].goal}`;
    if (!done) fillHint();
    $('talk-form').hidden = hintButton.hidden = $('talk-mic-note').hidden = done;
    mic.hidden = done || !voice.supported;
    $('talk-again').hidden = !done;
    $('talk-rename').hidden = !quest.name;
  }

  function answer(guesses) {
    const wasOn = quest.step;
    const result = quest.hear(guesses);
    if (!result.heard) return;
    if (!result.understood) wrong += 1;
    if (quest.step === 'done' && wasOn !== 'done') progress.record(INTRODUCE, { helped, wrong });
    show($('talk-heard'), `You said: ${result.heard}`);
    show($('talk-note'), result.note);
    if (quest.name) lastName = quest.name;
    showLine(result.reply);
    input.value = '';
    if (quest.step !== wasOn) showHint(false);
    else if (quest.misses >= 2) showHint(true); // stuck, so help without being asked
    showStep();
    panel.scrollTop = 0;
    if (quest.step === 'done') $('talk-again').focus({ preventScroll: true });
  }

  function begin() {
    voice.cancel();
    quest = createIntroduction();
    helped = false;
    wrong = 0;
    input.value = '';
    show($('talk-heard'), '');
    show($('talk-note'), '');
    showLine(quest.opening);
    showHint(false);
    showStep();
    focusInput();
  }

  // On a touch screen, focusing would throw the keyboard up over the person.
  function focusInput() {
    if (isTouch()) panel.focus({ preventScroll: true });
    else input.focus({ preventScroll: true });
  }

  function open() {
    if (quest || offer.hidden) return;
    before = { following: view.following, pitch: player.pitch };
    speech.load(CAST.answers.file); // ready before the first hint
    view.setFollowing(false); // face to face
    offer.hidden = true;
    panel.hidden = false;
    turning = true;
    onChange(true);
    begin();
    fitKeyboard();
  }

  function close() {
    if (!quest) return;
    voice.cancel();
    speech.stop();
    quest = null;
    panel.hidden = true;
    view.setFollowing(before.following);
    player.pitch = before.pitch;
    turning = true;
    input.blur();
    onChange(false);
  }

  const fitKeyboard = keepAboveKeyboard(panel);
  new ResizeObserver(() => { if (quest) turning = true; }).observe(panel); // hints and the keyboard change its size

  panel.tabIndex = -1;
  offer.addEventListener('click', open);
  $('talk-leave').addEventListener('click', close);
  $('talk-again').addEventListener('click', begin);
  $('talk-form').addEventListener('submit', (e) => {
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
    show($('talk-heard'), '');
    show($('talk-note'), '');
    voice.start();
  });
  $('talk-listen').addEventListener('click', () => { voice.cancel(); sayTheirs(); }); // works with the sound off too
  hintButton.addEventListener('click', () => {
    showHint(hint.hidden);
    if (hint.hidden) { if (answering) speech.stop(); } else if (sound.on) sayAnswer();
  });
  $('talk-hear-answer').addEventListener('click', sayAnswer); // works with the sound off too
  $('talk-rename').addEventListener('click', () => {
    voice.cancel();
    showLine(quest.forgetName());
    show($('talk-heard'), '');
    show($('talk-note'), 'If voice keeps getting your name wrong, type it.');
    showHint(false);
    showStep();
    focusInput();
  });
  addEventListener('keydown', (e) => {
    if (e.repeat || e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape' && quest) close();
    else if (e.code === 'KeyT' && !quest && !offer.hidden) { e.preventDefault(); open(); }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { voice.cancel(); speech.stop(); } });

  game.onFrame((dt) => {
    const dx = person.position.x - player.position.x, dz = person.position.z - player.position.z;
    if (!quest) {
      const offered = canOffer() && Math.hypot(dx, dz) <= NEAR;
      if (offered && offer.hidden) $('talk-offer-verb').textContent = progress.get(INTRODUCE) ? 'Talk again' : 'Talk';
      offer.hidden = !offered;
    }
    const loud = quest && !answering && !motion.reduced ? speech.level() : 0;
    mouth.visible = loud > 0.02;
    if (mouth.visible) mouth.scale.set(1 - loud * 0.2, 0.25 + loud, 1);
    if (!turning) return;

    // Turn to face each other. When the talk ends, only the person turns back.
    const ease = motion.reduced ? 1 : 1 - Math.exp(-dt * 7);
    const toPerson = Math.atan2(-dx, -dz);
    const personTurn = shortWay((quest ? toPerson + Math.PI : restingYaw) - person.rotation.y);
    person.rotation.y += personTurn * ease;
    let left = Math.abs(personTurn);
    if (quest) {
      const turn = shortWay(toPerson - player.yaw), tilt = tiltAbove(panel, camera, person.position.y + FACE_HEIGHT, Math.hypot(dx, dz)) - player.pitch;
      player.yaw += turn * ease;
      player.pitch += tilt * ease;
      player.heading = player.yaw;
      left = Math.max(left, Math.abs(turn), Math.abs(tilt));
    }
    if (left < 0.002) { turning = false; renderer.shadowMap.needsUpdate = true; }
  });

  return { close, get isOpen() { return quest !== null; } };
}
