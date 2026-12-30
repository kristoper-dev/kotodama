// Talking to someone: the offer when you are close, the panel, and turning to face each other.
// It runs every quest in quests.js. With swapped roles the player is the staff member, seen over their shoulder, and
// someone else stands where the player was. What is understood and answered is decided there and in conversation.js.
import { createConversation } from './conversation.js';
import { questsOf } from './quests.js';
import { questId } from './abilities.js';
import { levelOf, suits } from './level.js';
import { CAST } from './voices.js';
import { createVoice, NOT_HEARD } from './voice.js';
import { clearDistance } from './collision.js';
import { keepAboveKeyboard, tiltAbove, shortWay, isTouch } from './panel.js';

const NEAR = 2.3; // metres
const FACE_HEIGHT = 1.55; // of the person, above the ground they stand on
const HELD_HEIGHT = 1.46; // to fit their face and what they hold out
const BEHIND = 1.25, BESIDE = 0.62, ABOVE = 1.82; // the camera at the staff member's shoulder, in metres
const VOICE_NOTE = 'Speak: your browser may send your voice to its maker to turn it into text.';
const KEYBOARD_TIP = 'You can still speak: tap the typing box, choose a Japanese keyboard, and use the microphone on the keyboard.';
const NO_VOICE_NOTE = 'This browser has no voice input, so type your answer.';

const $ = (id) => document.getElementById(id);
const pause = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
const show = (el, text) => { el.textContent = text; el.hidden = !text; };

export function createTalk({ game, sound, speech, progress, canOffer, onChange }) {
  const { player, hero, view, motion, renderer, camera, things, visit, solids } = game;
  const people = game.people.filter((body) => questsOf(body.name).length)
    .map((body) => ({ id: body.name, body, restingYaw: body.rotation.y, mouth: body.getObjectByName('mouth') }));
  let near = null; // the person who can be talked to now
  let person = null; // the person being talked to
  let current = null; // the line on screen
  let answering = false; // the voice is saying the player's answer, not the person's line
  let lastName = ''; // from earlier in this visit, so the hint can use it
  const panel = $('talk'), offer = $('talk-offer'), input = $('talk-input'), mic = $('talk-mic'), hint = $('talk-hint'), hintButton = $('talk-hint-button'), choices = $('talk-choices'), other = $('talk-other'), skip = $('skip'), swap = $('talk-swap'), roles = $('talk-roles');
  let helped = false, wrong = 0; // for the saved progress
  let quest = null, talk = null; // which quest is being played, and how far it is
  let memory = {}; // what one café visit remembers, such as what was ordered
  let role = 'customer'; // who the player is: the customer, or the staff member
  let before = null, turning = false;

  const place = () => (visit.inside ? 'cafe' : '');
  const questsHere = (id = person.id, as = role) => questsOf(id, place(), levelOf(progress), as);
  // The other quest to go on with. Introducing yourself leads to the café door, and ordering leads to paying.
  const nextQuest = () => questsHere().find((q) => q !== quest);
  // The same situation from the other side. Not halfway through a café visit.
  const swapped = () => !place() && questsHere(person.id, role === 'staff' ? 'customer' : 'staff')[questsHere().indexOf(quest)];
  // Whose voice says what: the game's lines, and the answers for the player to copy.
  const theirFile = () => (role === 'staff' ? CAST.answers : CAST[person.id]).file;
  const answerFile = () => (role === 'staff' ? CAST[person.id] : CAST.answers).file;
  const theirMouth = () => (role === 'staff' ? hero.mouth : person.mouth);

  function setRole(next) {
    if (role === next) return;
    for (const mouth of [hero.mouth, person.mouth]) mouth.visible = false;
    role = next;
    const staff = role === 'staff';
    hero.setVisitor(staff);
    visit.setStaff(staff);
    if (!visit.inside) view.setFilm(staff ? overShoulder() : null);
    turning = true;
  }

  // Behind the staff member's left shoulder, since the right hand holds things, looking at the customer. Walls push it closer.
  function overShoulder(pitch = -0.15) {
    const { x, z } = person.body.position, dx = player.position.x - x, dz = player.position.z - z, gap = Math.hypot(dx, dz) || 1;
    const ahead = { x: dx / gap, z: dz / gap }, side = { x: ahead.z, y: 0, z: -ahead.x };
    const beside = clearDistance({ x, y: ABOVE, z }, side, BESIDE, solids);
    const from = { x: x + side.x * beside, y: ABOVE, z: z + side.z * beside };
    const back = clearDistance(from, { x: -ahead.x, y: 0, z: -ahead.z }, BEHIND, solids);
    const at = { x: from.x - ahead.x * back, z: from.z - ahead.z * back };
    const lookX = player.position.x - at.x, lookZ = player.position.z - at.z;
    return { x: at.x, y: ABOVE, z: at.z, yaw: Math.atan2(-lookX, -lookZ) - 0.12, pitch, height: FACE_HEIGHT, away: Math.hypot(lookX, lookZ) };
  }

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

  function sayTheirs() { answering = false; speech.speak(theirFile(), current.say); }

  // The answer for this step, with the player's name if they have typed or said it.
  function fillHint() {
    const answer = talk.hint({ typed: input.value, lastName });
    for (const part of ['jp', 'romaji', 'english']) hint.querySelector(`.${part}`).textContent = answer[part];
    return answer;
  }

  function sayAnswer() {
    voice.cancel();
    answering = true;
    speech.speak(answerFile(), fillHint().say);
  }

  function showHint(open) {
    if (open) helped = true;
    hint.hidden = !open;
    hintButton.setAttribute('aria-expanded', open);
    hintButton.textContent = open ? 'Hide hint' : 'Hint';
  }

  function showStep() {
    const done = talk.step === 'done';
    $('talk-steps').replaceChildren(...talk.steps.map((id) => {
      const { name } = quest.steps[id];
      const item = document.createElement('li');
      const finished = talk.finished.includes(id);
      item.textContent = finished ? `✓ ${name}` : name;
      if (id === talk.step) item.setAttribute('aria-current', 'step');
      return item;
    }));
    $('talk-goal').textContent = done ? quest.finished : `Goal: ${talk.goal}`;
    if (!done) fillHint();
    $('talk-form').hidden = hintButton.hidden = done;
    mic.hidden = done || !voice.supported;
    $('talk-again').hidden = !done || Boolean(talk.going);
    const next = done && !talk.going && nextQuest();
    other.hidden = !next;
    swap.hidden = !done || Boolean(talk.going) || !swapped();
    if (next) other.textContent = next.title;
    const menu = quest.menu && talk.step === 'order' ? quest.menu.filter((dish) => suits(dish, talk.level)) : [];
    showMenu(menu);
    $('talk-mic-note').hidden = done || menu.length > 0; // the menu needs the room
    $('talk-rename').hidden = !quest.fix || !talk.facts.name;
  }

  function showMenu(dishes) {
    const menu = $('talk-menu');
    menu.hidden = !dishes.length;
    menu.replaceChildren(...dishes.map(({ jp, romaji, english, price }) => {
      const item = document.createElement('li'), name = document.createElement('span');
      name.lang = 'ja';
      name.textContent = jp;
      item.append(name, ` ${romaji}, ${english}, ${price} yen`);
      return item;
    }));
  }

  // Lets them finish the sentence, then walks: into the café, out of it, or away. `mine` stops it if the talk was left.
  async function goOn(mine) {
    const { going } = mine, still = () => talk === mine;
    await pause(1200);
    for (let waited = 0; still() && speech.talking && waited < 8000; waited += 100) await pause(100);
    if (!still()) return;
    if (going === 'in') {
      memory = {};
      await walk(() => visit.goIn());
      if (person) begin(questsHere()[0]);
    } else {
      await walk(() => (going === 'out' ? visit.goOut() : visit.walkAway()));
      close();
    }
  }

  // Hides the panel while people walk.
  async function walk(run) {
    voice.cancel();
    talk = null;
    theirMouth().visible = false;
    turning = false;
    panel.hidden = true;
    skip.hidden = motion.reduced;
    if (!motion.reduced) skip.focus({ preventScroll: true });
    await run();
    skip.hidden = true;
    if (person) panel.hidden = false;
  }

  // The Leave button. From inside the café, you walk out.
  async function leave() {
    if (!person || visit.playing) return;
    speech.stop();
    if (visit.inside) await walk(() => visit.goOut());
    close();
  }

  function answer(guesses) {
    if (!talk) return;
    const wasOn = talk.step;
    const result = talk.hear(guesses);
    if (!result.heard) return;
    if (!result.understood) wrong += 1;
    if (talk.step === 'done' && wasOn !== 'done') {
      progress.record(questId(quest.id), { helped, wrong });
      if (role === 'customer') things.give(talk.held);
      if (talk.going) goOn(talk);
    }
    if (talk.table) things.setTable(talk.table);
    showHeld();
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
    if (talk.step === 'done' && !talk.going) (other.hidden ? $('talk-again') : other).focus({ preventScroll: true });
  }

  // In the person's hand. With swapped roles, the customer takes what the player hands over.
  function showHeld() {
    const given = role === 'staff' && (talk.finished.includes('give') || talk.held !== (quest.held ?? null));
    things.offer(person.id, given && !talk.held?.startsWith('way-') ? null : talk.held);
    things.handOver(given ? talk.held : null);
  }

  function begin(chosen) {
    voice.cancel();
    quest = chosen;
    talk = createConversation(quest, { level: levelOf(progress), memory, pick: (list) => list[Math.floor(Math.random() * list.length)] });
    if (talk.table) things.setTable(talk.table);
    helped = false;
    wrong = 0;
    input.value = '';
    $('talk-title').textContent = quest.title;
    choices.hidden = roles.hidden = true;
    show($('talk-role'), role === 'staff' ? `You are the person ${CAST[person.id].where}.` : '');
    panel.classList.remove('choosing');
    $('talk-main').hidden = $('talk-steps').hidden = false;
    showHeld();
    show($('talk-heard'), '');
    show($('talk-note'), '');
    showLine(talk.opening);
    showHint(false);
    showStep();
    panel.scrollTop = 0;
    focusInput();
  }

  // Someone with more than one quest: ask which. The first one not done yet stands out.
  function choose() {
    const quests = questsHere();
    $('talk-role').hidden = true;
    showRoles();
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

  // Who to be. Changing it changes the list below, and the view.
  function showRoles() {
    roles.hidden = false;
    roles.replaceChildren(...Object.entries(CAST[person.id].roles).map(([as, words]) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = words;
      button.setAttribute('aria-pressed', as === role);
      button.addEventListener('click', () => {
        setRole(as);
        choose();
        roles.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
      });
      return button;
    }));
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
    choose();
    fitKeyboard();
  }

  function close() {
    if (!person) return;
    voice.cancel();
    speech.stop();
    visit.reset();
    skip.hidden = true;
    things.offer(person.id, null);
    setRole('customer');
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
  $('talk-leave').addEventListener('click', leave);
  skip.addEventListener('click', () => visit.skip());
  $('talk-again').addEventListener('click', () => begin(quest));
  other.addEventListener('click', () => begin(nextQuest()));
  swap.addEventListener('click', () => { const next = swapped(); setRole(role === 'staff' ? 'customer' : 'staff'); begin(next); });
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
    if (e.key === 'Escape' && person) { if (visit.playing) visit.skip(); else leave(); }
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
        $('talk-offer-verb').textContent = questsHere(found.id).every((q) => progress.get(questId(q.id))) ? 'Talk again' : 'Talk';
      }
      near = found;
      offer.hidden = !near;
    }
    if (talk) {
      const loud = !answering && !motion.reduced ? speech.level() : 0, mouth = theirMouth();
      mouth.visible = loud > 0.02;
      if (mouth.visible) mouth.scale.set(1 - loud * 0.2, 0.25 + loud, 1);
    }
    if (!turning || visit.playing) return;

    // Turn to face each other. When the talk ends, only the person turns back.
    const ease = motion.reduced ? 1 : 1 - Math.exp(-dt * 7);
    if (visit.inside) { // both sit or stand still, so only the camera tilts to stay above the panel
      const { film } = view, tilt = tiltAbove(panel, camera, film.height, film.away) - film.pitch;
      film.pitch += tilt * ease;
      if (Math.abs(tilt) < 0.002) turning = false;
      return;
    }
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
      if (role !== 'staff' || !view.film) continue; // no film: just walked out of the café, and about to close
      const { film } = view, shot = overShoulder(film.pitch), nod = tiltAbove(panel, camera, shot.height, shot.away) - film.pitch;
      shot.pitch += nod * ease;
      view.setFilm(shot);
      left = Math.max(left, Math.abs(nod));
    }
    if (left < 0.002) { turning = false; renderer.shadowMap.needsUpdate = true; }
  });

  return { close, get isOpen() { return person !== null; } };
}
