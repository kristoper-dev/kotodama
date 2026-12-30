// Writing hiragana at the board: choose a letter, watch it, trace it, then write it from memory.
// The letters are in letters.js, stroke checking in stroke-check.js, and the drawing sheet in ink.js.
import { LETTERS, WORDS, spoken } from './letters.js';
import { STROKES } from './strokes.js';
import { judge, strokeNote } from './stroke-check.js';
import { letterId } from './abilities.js';
import { CAST } from './voices.js';
import { SPOTS } from './layout.js';
import { filmAbove } from './panel.js';
import { createInk } from './ink.js';
import { makeSheet, SHEET } from './world/writing-board.js';

const HELP_AFTER = 2; // wrong tries at one stroke before help comes by itself
const PLACE = SPOTS.write;

const $ = (id) => document.getElementById(id);
const show = (el, text) => { el.textContent = text; el.hidden = !text; };

export function createWriting({ game, sound, speech, progress, onChange }) {
  const { view, camera, scene, motion, onFrame } = game;
  const panel = $('write'), watch = $('write-watch'), next = $('write-next');
  const sheet = makeSheet(scene, PLACE);
  let open = false;
  let letter = null; // { index, stage: trace, memory, showing or done, stroke, misses, wrong, helped }

  const isWritten = ({ kana }) => progress.get(letterId(kana)) !== null;
  const current = () => LETTERS[letter.index];
  const strokes = () => STROKES[current().kana];

  const ink = createInk($('write-pad'), {
    motion,
    onStart() { ink.clearHelp(); },
    onStroke: check,
  });

  function say(text) { speech.speak(CAST.letters.file, [spoken(text)]); }

  // --- Choosing a letter ---
  function choose() {
    letter = null;
    speech.stop();
    ink.clearHelp();
    ink.setEnabled(false);
    const first = LETTERS.findIndex((l) => !isWritten(l));
    $('write-letters').replaceChildren(...WORDS.map((word) => {
      const row = document.createElement('div'), about = document.createElement('p'), keys = document.createElement('div');
      about.textContent = `${word.romaji}: ${word.english}`;
      keys.className = 'letters';
      LETTERS.forEach((l, i) => {
        if (l.word !== word) return;
        const key = document.createElement('button'), jp = document.createElement('span');
        key.type = 'button';
        jp.lang = 'ja';
        jp.textContent = l.kana;
        key.append(jp);
        key.className = isWritten(l) ? 'quiet written' : i === first ? 'first' : 'quiet';
        key.setAttribute('aria-label', `Write ${l.sound}${isWritten(l) ? ', written before' : ''}`);
        key.addEventListener('click', () => begin(i));
        keys.append(key);
      });
      row.append(keys, about);
      return row;
    }));
    const left = LETTERS.filter((l) => !isWritten(l)).length;
    $('write-title').textContent = 'Write letters';
    $('write-about').textContent = left === LETTERS.length ? 'Ten letters, from three words you meet here. Start with the bright one.'
      : left ? `${left} still to write. Tap a letter to write it.` : 'You have written all ten. Tap one to practise it again.';
    $('write-choose').hidden = false;
    $('write-main').hidden = true;
    aim();
    panel.focus({ preventScroll: true });
  }

  // --- Writing one letter ---
  async function begin(index) {
    letter = { index, stage: 'trace', stroke: 0, misses: 0, wrong: 0, helped: false };
    $('write-choose').hidden = true;
    $('write-main').hidden = false;
    show($('write-note'), 'Watch how it is written, or start tracing.');
    draw();
    aim();
    panel.scrollTop = 0;
    panel.focus({ preventScroll: true });
    if (sound.on) say(current().kana);
    await demonstrate();
  }

  async function demonstrate(from = 0) {
    const mine = letter;
    if (await ink.play(strokes(), from) && letter === mine && letter.stage === 'trace') markNext();
  }

  // Shows where the next stroke starts. From memory nothing is shown, unless help is wanted.
  function markNext() {
    if (letter.stage === 'trace') ink.mark(strokes()[letter.stroke], letter.stroke + 1, false);
  }

  function draw() {
    const { stage, stroke, index } = letter, { kana, sound: says, word } = current(), all = strokes(), done = stage === 'done';
    $('write-title').textContent = `Letter ${index + 1} of ${LETTERS.length}`;
    ink.draw({ pale: stage === 'trace' ? all : [], written: done ? all : stage === 'showing' ? [] : all.slice(0, stroke) });
    ink.setEnabled(stage === 'trace' || stage === 'memory');
    $('write-sound').textContent = says;
    $('write-word').replaceChildren(...[...word.kana].map((c) => { const el = document.createElement(c === kana ? 'strong' : 'span'); el.textContent = c; return el; }));
    $('write-meaning').textContent = `${word.romaji}: ${word.english}. ${word.from}`;
    const which = all.length === 1 ? '' : ` Stroke ${stroke + 1} of ${all.length}.`;
    $('write-goal').textContent = stage === 'trace' ? `Trace it.${which}` : stage === 'memory' ? `Now from memory.${which}` : stage === 'showing' ? 'Watch the strokes.' : `${kana} is "${says}".`;
    watch.hidden = done || stage === 'showing';
    watch.textContent = stage === 'memory' ? 'Hint' : 'Watch again';
    $('write-show').hidden = watch.hidden;
    next.hidden = $('write-all').hidden = !done;
    next.textContent = LETTERS.some((l) => !isWritten(l)) ? 'Next letter' : 'Done';
    $('write-again').hidden = !done;
  }

  function check(points) {
    if (!letter || (letter.stage !== 'trace' && letter.stage !== 'memory')) return;
    const result = judge(points, strokes(), letter.stroke, letter.stage);
    if (!result.ok) {
      letter.misses++;
      letter.wrong++;
      show($('write-note'), strokeNote(result, letter.stroke, strokes().length));
      if (letter.stage === 'trace') { if (letter.misses >= HELP_AFTER) showStroke(); else markNext(); } else if (letter.misses >= HELP_AFTER) hint();
      return;
    }
    letter.stroke++;
    letter.misses = 0;
    show($('write-note'), '✓ Good.');
    if (letter.stroke === strokes().length) {
      if (letter.stage === 'memory') { finish(); return; }
      Object.assign(letter, { stage: 'memory', stroke: 0 });
      show($('write-note'), '✓ Good. Now the guide is gone.');
      ink.clearHelp();
    }
    draw();
    markNext();
  }

  // Plays only the stroke that comes next, then waits for the player.
  async function showStroke() {
    const mine = letter, { stroke } = letter;
    if (await ink.play(strokes(), stroke, stroke + 1) && letter === mine && mine.stroke === stroke) {
      if (mine.stage === 'trace') markNext(); else if (mine.stage === 'memory') ink.mark(strokes()[stroke], stroke + 1, true);
    }
  }
  function hint() {
    letter.helped = true;
    showStroke();
  }

  // Writes it for a player who cannot or does not want to. Counts as help.
  async function showAll() {
    const mine = letter;
    Object.assign(letter, { stage: 'showing', helped: true, stroke: 0 });
    show($('write-note'), '');
    draw();
    panel.focus({ preventScroll: true });
    if (sound.on) say(current().kana);
    if (await ink.play(strokes()) && letter === mine) finish(true);
  }

  function finish(shown = false) {
    const { helped, wrong } = letter, { kana, word } = current();
    progress.record(letterId(kana), { helped, wrong });
    letter.stage = 'done';
    ink.clearHelp();
    const whole = LETTERS.filter((l) => l.word === word).every(isWritten);
    const wrote = shown ? 'That is how it goes. Try it in the air with your finger.' : helped ? '✓ You wrote it, with a little help.' : '✓ You wrote it from memory!';
    show($('write-note'), whole ? `${wrote} That is every letter of ${word.kana} (${word.romaji}).` : wrote);
    refresh();
    draw();
    if (sound.on) say(whole ? word.kana : kana);
    next.focus({ preventScroll: true });
  }

  // The next letter that has not been written yet, looking forward first.
  function goOn() {
    const order = LETTERS.map((_, i) => (letter.index + 1 + i) % LETTERS.length), found = order.find((i) => !isWritten(LETTERS[i]));
    if (found === undefined) close(); else begin(found);
  }

  // --- The board in the town ---
  function refresh() { sheet.show(LETTERS.filter(isWritten).map((l) => l.kana)); }
  function aim() { if (open) view.setFilm(filmAbove(panel, camera, { x: PLACE.x, z: PLACE.z, yaw: Math.PI / 2, middle: SHEET.middle, width: SHEET.width + 0.3, height: SHEET.height + 0.2 })); }
  let since = 0;
  onFrame((dt) => { since += dt; if (since > 0.5) { since = 0; refresh(); } }); // also after "Start over", or writing in another tab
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
    letter = null;
    speech.stop();
    ink.clearHelp();
    ink.setEnabled(false);
    panel.hidden = true;
    view.setFilm(null);
    onChange(false);
  }

  panel.tabIndex = -1;
  new ResizeObserver(aim).observe(panel);
  addEventListener('resize', aim);
  $('write-leave').addEventListener('click', close);
  $('write-hear').addEventListener('click', () => say(current().kana)); // works with the sound off too
  $('write-show').addEventListener('click', showAll);
  $('write-all').addEventListener('click', choose);
  $('write-again').addEventListener('click', () => begin(letter.index));
  next.addEventListener('click', goOn);
  watch.addEventListener('click', () => {
    if (letter.stage === 'memory') { show($('write-note'), ''); hint(); } else demonstrate(letter.stroke);
  });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && open && !e.repeat) close(); });

  return { open: start, close, get isOpen() { return open; } };
}
