// The "What I can do" page of the start card, the welcome-back line, and starting over.
// The words come from abilities.js, and the saved data from progress.js.
import { whatICanDo, welcomeBack, NOTES } from './abilities.js';

const $ = (id) => document.getElementById(id);

function japanese(text) {
  const el = document.createElement('span');
  el.lang = 'ja';
  el.textContent = text;
  return el;
}

export function createCanDo(progress) {
  const main = $('card-main'), page = $('can'), openButton = $('can-open'), ask = $('can-ask'), over = $('can-over');

  function fill(section, abilities) {
    section.hidden = !abilities.length;
    section.querySelector('ul').replaceChildren(...abilities.map(({ can, jp, detail }) => {
      const item = document.createElement('li'), name = document.createElement('strong'), more = document.createElement('span');
      name.append(can, ...(jp ? [' ', japanese(jp)] : []));
      more.className = 'detail';
      more.textContent = detail;
      item.append(name, more);
      return item;
    }));
  }

  function draw() {
    const { alone, withHelp } = whatICanDo(progress);
    const empty = !alone.length && !withHelp.length;
    fill($('can-alone'), alone);
    fill($('can-help'), withHelp);
    $('can-empty').textContent = NOTES.empty;
    $('can-empty').hidden = !empty;
    $('can-note').textContent = progress.saving ? NOTES.saving : NOTES.notSaving;
    ask.hidden = true;
    over.hidden = empty;
  }

  function open() {
    draw();
    main.hidden = true;
    page.hidden = false;
    $('card').scrollTop = 0;
    $('can-title').focus({ preventScroll: true });
  }

  function close() {
    if (page.hidden) return;
    page.hidden = true;
    main.hidden = false;
    $('card').scrollTop = 0;
    openButton.focus({ preventScroll: true });
  }

  function setAsking(asking) {
    ask.hidden = !asking;
    over.hidden = asking;
    (asking ? $('can-keep') : over).focus();
    if (asking) ask.scrollIntoView({ block: 'nearest' });
  }

  const welcome = welcomeBack(progress);
  if (welcome) $('welcome').replaceChildren(welcome.text, ...(welcome.jp ? [' ', japanese(welcome.jp)] : []), '.');
  $('welcome').hidden = !welcome;

  openButton.addEventListener('click', open);
  $('can-back').addEventListener('click', close);
  over.addEventListener('click', () => setAsking(true));
  $('can-keep').addEventListener('click', () => setAsking(false));
  $('can-forget').addEventListener('click', () => {
    progress.startOver();
    $('welcome').hidden = true;
    draw();
    $('can-title').focus();
  });
  addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || e.repeat || page.hidden || $('card').hidden) return;
    if (ask.hidden) close(); else setAsking(false);
  });

  return { hideWelcome() { $('welcome').hidden = true; } };
}
