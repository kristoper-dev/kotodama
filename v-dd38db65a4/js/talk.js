// Talking to someone: the offer when you are close, the panel, and turning to face each other.
// It runs every quest in quests.js. What is understood and answered is decided there and in conversation.js.
import { createConversation } from './conversation.js';
import { questsOf } from './quests.js';
import { questId } from './abilities.js';
import { CAST } from './voices.js';
import { createVoice, NOT_HEARD } from './voice.js';
import { keepAboveKeyboard, tiltAbove, shortWay, isTouch } from './panel.js';

const NEAR = 2.3; // metres
const FACE_HEIGHT = 1.55; // of the person, above the ground they stand on
const HELD_HEIGHT = 1.46; // to fit their face and what they hold out
const VOICE_NOTE = 'Speak: your browser may send your voice to its maker to turn it into text.';
const KEYBOARD_TIP = 'You can still speak: tap the typing box, choose a Japanese keyboard, and use the microphone on the keyboard.';
const NO_VOICE_NOTE = 'This browser has no voice input, so type your answer.';

const $ = (id) => document.getElementById(id);
const show = (el, text) => { el.textContent = text; el.hidden = !text; };

export function createTalk({ game, sound, speech, progress, canOffer, onChange }) {
  const { player, view, motion, renderer, camera, things } = game;
  const people = game.people.filter((body) => questsOf(body.name).length)
    .map((body) => ({ id: body.name, body, restingYaw: body.rotation.y, mouth: body.getObjectByName('mouth') }));
  let near = null; // the person who can be talked to now
  let person = null; // the person being talked to
  let current = null; // the line on screen
  let answering = false; // the voice is saying the player's answer, not the person's line
  let lastName = ''; // from earlier in this visit, so the hint can use it
  const panel = $('talk'), offer = $('talk-offer'), input = $('talk-input'), mic = $('talk-mic'), hint = $('talk-hint'), hintButton = $('talk-hint-button'), choices = $('talk-choices'), other = $('talk-other');
  let helped = false, wrong = 0; // for the saved progress
  let quest = null, talk = null; // which quest is being played, and how far it is
  let before = null, turning = false;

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
  if (voice.supported) { input.placeholder = 'Or type it here'; $('talk-send').className = 'quiet'; }
  $('talk-mic-note').textContent = voice.supported ? VOICE_NOTE : NO_VOICE_NOTE;

  function showLine(line) {
    const { jp, romaji, english } = current = line;
    $('talk-jp').textContent = jp;
    $('talk-romaji').textContent = romaji;
    $('talk-english').textContent = english;
    if (sound.on) sayTheirs();
  }

  function sayTheirs() { answering = false; speech.speak(CAST[person.id].file, current.say); }

  // The answer for this step, with the player's name if they have typed or said it.
  function fillHint() {
    const answer = talk.hint({ typed: input.value, lastName });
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
    const done = talk.step === 'done';
    $('talk-steps').replaceChildren(...Object.entries(quest.steps).map(([id, { name }]) => {
      const item = document.createElement('li');
      const finished = talk.finished.includes(id);
      item.textContent = finished ? `✓ ${name}` : name;
      if (id === talk.step) item.setAttribute('aria-current', 'step');
      return item;
    }));
    $('talk-goal').textContent = done ? quest.finished : `Goal: ${quest.steps[talk.step].goal}`;
    if (!done) fillHint();
    $('talk-form').hidden = hintButton.hidden = $('talk-mic-note').hidden = done;
    mic.hidden = done || !voice.supported;
    $('talk-again').hidden = !done;
    const next = done && questsOf(person.id).find((q) => q !== quest);
    other.hidden = !next;
    if (next) other.textContent = next.title;
    $('talk-rename').hidden = !quest.fix || !talk.facts.name;
  }

  function answer(guesses) {
    if (!talk) return;
    const wasOn = talk.step;
    const result = talk.hear(guesses);
    if (!result.heard) return;
    if (!result.understood) wrong += 1;
    if (talk.step === 'done' && wasOn !== 'done') {
      progress.record(questId(quest.id), { helped, wrong });
      things.give(talk.held);
    }
    things.offer(person.id, talk.held);
    turning = true; // the view tilts down a little to what they hold
    show($('talk-heard'), `You said: ${result.heard}`);
    show($('talk-note'), result.note);
    if (talk.facts.name) lastName = talk.facts.name;
    showLine(result.reply);
    input.value = '';
    if (talk.step !== wasOn) showHint(false);
    else if (talk.misses >= 2) showHint(true); // stuck, so help without being asked
    showStep();
    panel.scrollTop = 0;
    if (talk.step === 'done') (other.hidden ? $('talk-again') : other).focus({ preventScroll: true });
  }

  function begin(chosen) {
    voice.cancel();
    quest = chosen;
    talk = createConversation(quest);
    helped = false;
    wrong = 0;
    input.value = '';
    $('talk-title').textContent = quest.title;
    choices.hidden = true;
    panel.classList.remove('choosing');
    $('talk-main').hidden = $('talk-steps').hidden = false;
    things.offer(person.id, talk.held);
    show($('talk-heard'), '');
    show($('talk-note'), '');
    showLine(talk.opening);
    showHint(false);
    showStep();
    panel.scrollTop = 0;
    focusInput();
  }

  // Someone with more than one quest: ask which. The first one not done yet stands out.
  function choose(quests) {
    $('talk-title').textContent = 'What do you want to practise?';
    $('talk-main').hidden = $('talk-steps').hidden = true;
    choices.hidden = false;
    panel.classList.add('choosing');
    const next = quests.find((q) => !progress.get(questId(q.id)));
    choices.replaceChildren(...quests.map((q) => {
      const button = document.createElement('button'), detail = document.createElement('span');
      button.type = 'button';
      button.className = q === next ? '' : 'quiet';
      detail.className = 'detail';
      detail.textContent = progress.get(questId(q.id)) ? 'Done before. Practise it again.' : q.ability.english;
      button.append(q.title, detail);
      button.addEventListener('click', () => begin(q));
      return button;
    }));
    (isTouch() ? panel : choices.querySelector(':not(.quiet)') ?? choices.firstChild).focus({ preventScroll: true });
  }

  // On a touch screen, focusing would throw the keyboard up over the person.
  function focusInput() {
    if (isTouch()) panel.focus({ preventScroll: true });
    else input.focus({ preventScroll: true });
  }

  function open() {
    if (person || offer.hidden) return;
    person = near;
    before = { following: view.following, pitch: player.pitch };
    speech.load(CAST.answers.file); // ready before the first hint
    view.setFollowing(false); // face to face
    offer.hidden = true;
    panel.hidden = false;
    turning = true;
    onChange(true);
    const quests = questsOf(person.id);
    if (quests.length > 1) choose(quests); else begin(quests[0]);
    fitKeyboard();
  }

  function close() {
    if (!person) return;
    voice.cancel();
    speech.stop();
    things.offer(person.id, null);
    person.mouth.visible = false;
    person = quest = talk = null;
    panel.hidden = true;
    view.setFollowing(before.following);
    player.pitch = before.pitch;
    turning = true;
    input.blur();
    onChange(false);
  }

  const fitKeyboard = keepAboveKeyboard(panel);
  new ResizeObserver(() => { if (person) turning = true; }).observe(panel); // hints and the keyboard change its size

  panel.tabIndex = -1;
  offer.addEventListener('click', open);
  $('talk-leave').addEventListener('click', close);
  $('talk-again').addEventListener('click', () => begin(quest));
  other.addEventListener('click', () => begin(questsOf(person.id).find((q) => q !== quest)));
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
    showLine(talk.redo());
    show($('talk-heard'), '');
    show($('talk-note'), 'If voice keeps getting your name wrong, type it.');
    showHint(false);
    showStep();
    focusInput();
  });
  addEventListener('keydown', (e) => {
    if (e.repeat || e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape' && person) close();
    else if (e.code === 'KeyT' && !person && !offer.hidden) { e.preventDefault(); open(); }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { voice.cancel(); speech.stop(); } });

  // Who is close enough to talk to. The nearest one, if there are several.
  function findNear() {
    if (!canOffer()) return null;
    const far = ({ body }) => Math.hypot(body.position.x - player.position.x, body.position.z - player.position.z);
    const [nearest] = [...people].sort((a, b) => far(a) - far(b));
    return far(nearest) <= NEAR ? nearest : null;
  }

  game.onFrame((dt) => {
    if (!person) {
      const found = findNear();
      if (found && found !== near) {
        speech.load(CAST[found.id].file);
        $('talk-offer-verb').textContent = questsOf(found.id).every((q) => progress.get(questId(q.id))) ? 'Talk again' : 'Talk';
      }
      near = found;
      offer.hidden = !near;
    }
    if (talk) {
      const loud = !answering && !motion.reduced ? speech.level() : 0, { mouth } = person;
      mouth.visible = loud > 0.02;
      if (mouth.visible) mouth.scale.set(1 - loud * 0.2, 0.25 + loud, 1);
    }
    if (!turning) return;

    // Turn to face each other. When the talk ends, only the person turns back.
    const ease = motion.reduced ? 1 : 1 - Math.exp(-dt * 7);
    let left = 0;
    for (const one of people) {
      const { body } = one, dx = body.position.x - player.position.x, dz = body.position.z - player.position.z;
      const toPerson = Math.atan2(-dx, -dz);
      const bodyTurn = shortWay((one === person ? toPerson + Math.PI : one.restingYaw) - body.rotation.y);
      body.rotation.y += bodyTurn * ease;
      left = Math.max(left, Math.abs(bodyTurn));
      if (one !== person) continue;
      const turn = shortWay(toPerson - player.yaw), tilt = tiltAbove(panel, camera, body.position.y + (things.isOffered(one.id) ? HELD_HEIGHT : FACE_HEIGHT), Math.hypot(dx, dz)) - player.pitch;
      player.yaw += turn * ease;
      player.pitch += tilt * ease;
      player.heading = player.yaw;
      left = Math.max(left, Math.abs(turn), Math.abs(tilt));
    }
    if (left < 0.002) { turning = false; renderer.shadowMap.needsUpdate = true; }
  });

  return { close, get isOpen() { return person !== null; } };
}
