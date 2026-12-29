// Talking to someone: the offer when you are close, the panel, and turning to face each other.
// What is understood and answered is decided in quest-introduce.js.
import { createIntroduction, STEPS } from './quest-introduce.js';
import { createVoice, NOT_HEARD } from './voice.js';

const PERSON = 'cafe-person';
const NEAR = 2.3; // metres
const FACE_HEIGHT = 1.55; // of the person, above the ground they stand on
const STEP_NAMES = { greet: 'Greet', name: 'Name', close: 'Finish' };
const VOICE_NOTE = 'Speak: your browser may send your voice to its maker to turn it into text.';
const KEYBOARD_TIP = 'You can still speak: tap the typing box, choose a Japanese keyboard, and use the microphone on the keyboard.';
const NO_VOICE_NOTE = 'This browser has no voice input, so type your answer.';

const $ = (id) => document.getElementById(id);
const show = (el, text) => { el.textContent = text; el.hidden = !text; };
const shortWay = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle));

export function createTalk({ game, canOffer, onChange }) {
  const { player, view, motion, renderer, camera } = game;
  const person = game.people.find((p) => p.name === PERSON);
  const restingYaw = person.rotation.y;
  const panel = $('talk'), offer = $('talk-offer'), input = $('talk-input'), mic = $('talk-mic'), hint = $('talk-hint'), hintButton = $('talk-hint-button');
  let quest = null, before = null, turning = false;

  const voice = createVoice({
    onState(listening) {
      mic.setAttribute('aria-pressed', listening);
      mic.textContent = listening ? 'Listening… press when done' : 'Speak';
    },
    onPartial: (text) => show($('talk-heard'), `Hearing: ${text}`),
    onHeard: (guesses) => answer(guesses),
    onProblem(message, reason) {
      show($('talk-heard'), '');
      const tip = message === NOT_HEARD ? '' : matchMedia('(pointer: coarse)').matches ? KEYBOARD_TIP : reason && 'Try again, or type.';
      show($('talk-note'), [message, tip, reason && `(Browser says: ${reason})`].filter(Boolean).join(' '));
    },
  });
  mic.hidden = !voice.supported;
  $('talk-mic-note').textContent = voice.supported ? VOICE_NOTE : NO_VOICE_NOTE;

  function showLine({ jp, romaji, english }) {
    $('talk-jp').textContent = jp;
    $('talk-romaji').textContent = romaji;
    $('talk-english').textContent = english;
  }

  function showHint(open) {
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
    if (!done) for (const [part, text] of [['jp', 'jp'], ['romaji', 'romaji'], ['english', 'english']]) hint.querySelector(`.${part}`).textContent = STEPS[quest.step].hint[text];
    $('talk-form').hidden = hintButton.hidden = $('talk-mic-note').hidden = done;
    mic.hidden = done || !voice.supported;
    $('talk-again').hidden = !done;
    $('talk-rename').hidden = !quest.name;
  }

  function answer(guesses) {
    const wasOn = quest.step;
    const result = quest.hear(guesses);
    if (!result.heard) return;
    show($('talk-heard'), `You said: ${result.heard}`);
    show($('talk-note'), result.note);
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
    if (matchMedia('(pointer: coarse)').matches) panel.focus({ preventScroll: true });
    else input.focus({ preventScroll: true });
  }

  function open() {
    if (quest || offer.hidden) return;
    before = { following: view.following, pitch: player.pitch };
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
    quest = null;
    panel.hidden = true;
    view.setFollowing(before.following);
    player.pitch = before.pitch;
    turning = true;
    input.blur();
    onChange(false);
  }

  // Phone keyboards cover the page instead of shrinking it, so lift the panel above them.
  function fitKeyboard() {
    const seen = window.visualViewport;
    if (!seen || !quest) return;
    const covered = Math.max(0, innerHeight - seen.height - seen.offsetTop);
    panel.style.setProperty('--keyboard', `${Math.round(covered)}px`);
    panel.classList.toggle('short', seen.height < 480);
  }
  window.visualViewport?.addEventListener('resize', fitKeyboard);
  window.visualViewport?.addEventListener('scroll', fitKeyboard);

  // Where to look so the person's face sits in the middle of the space above the panel.
  function lookAtFace(distance) {
    const space = panel.getBoundingClientRect().top / innerHeight; // 0 is none, 1 is the whole screen
    const upFromMiddle = Math.max(0, Math.min(0.8, 1 - space));
    const lift = Math.atan(upFromMiddle * Math.tan((camera.fov * Math.PI) / 360));
    const face = Math.atan2(person.position.y + FACE_HEIGHT - camera.position.y, distance);
    return face - lift;
  }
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
  hintButton.addEventListener('click', () => showHint(hint.hidden));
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
  document.addEventListener('visibilitychange', () => { if (document.hidden) voice.cancel(); });

  game.onFrame((dt) => {
    const dx = person.position.x - player.position.x, dz = person.position.z - player.position.z;
    if (!quest) offer.hidden = !canOffer() || Math.hypot(dx, dz) > NEAR;
    if (!turning) return;

    // Turn to face each other. When the talk ends, only the person turns back.
    const ease = motion.reduced ? 1 : 1 - Math.exp(-dt * 7);
    const toPerson = Math.atan2(-dx, -dz);
    const personTurn = shortWay((quest ? toPerson + Math.PI : restingYaw) - person.rotation.y);
    person.rotation.y += personTurn * ease;
    let left = Math.abs(personTurn);
    if (quest) {
      const turn = shortWay(toPerson - player.yaw), tilt = lookAtFace(Math.hypot(dx, dz)) - player.pitch;
      player.yaw += turn * ease;
      player.pitch += tilt * ease;
      player.heading = player.yaw;
      left = Math.max(left, Math.abs(turn), Math.abs(tilt));
    }
    if (left < 0.002) { turning = false; renderer.shadowMap.needsUpdate = true; }
  });

  return { close, get isOpen() { return quest !== null; } };
}
