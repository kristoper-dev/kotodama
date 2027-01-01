// Starts the page: checks that 3D works, loads the game, and runs the start card.
const $ = (id) => document.getElementById(id);
const card = $('card'), canvas = $('view'), start = $('start'), help = $('help'), viewButton = $('view-button'), soundButton = $('sound-button'), lookButton = $('look-button');
const corner = [help, viewButton, soundButton, lookButton];

function showMessage(title, text) {
  $('message-title').textContent = title;
  $('message-text').textContent = text;
  $('message').hidden = false;
  for (const id of ['talk', 'talk-offer', 'read', 'read-offer', 'write', 'build', 'spot-offer', 'skip']) $(id).hidden = true;
  for (const button of corner) button.hidden = true;
  card.hidden = $('stick').hidden = true;
}

function canDo3D() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return Boolean(gl);
  } catch { return false; }
}

async function boot() {
  const debug = new URLSearchParams(location.search);
  if (debug.has('no3d') || !canDo3D()) {
    showMessage('3D is not available here', 'This street needs 3D graphics. Try an up-to-date Chrome, Safari, Edge or Firefox, or another device.');
    return;
  }
  let game, talk, reading, writing, building, sound, speech, progress, canDo, createTalk, createReading, createWriting, createBuilding, createSpots, SPOTS, createSound, createSpeech, createProgress, createCanDo, createLookChoice, savedLook;
  const panels = () => [talk, reading, writing, building].filter(Boolean);
  const busy = () => panels().some((panel) => panel.isOpen);
  try {
    const { startGame } = await import('./game.js');
    ({ createTalk } = await import('./talk.js'));
    ({ createReading } = await import('./read.js'));
    ({ createWriting } = await import('./write.js'));
    ({ createBuilding } = await import('./build.js'));
    ({ createSpots } = await import('./spots.js'));
    ({ SPOTS } = await import('./layout.js'));
    ({ createSound } = await import('./sound.js'));
    ({ createSpeech } = await import('./speech.js'));
    ({ createProgress } = await import('./progress.js'));
    ({ createCanDo } = await import('./can-do.js'));
    ({ createLookChoice, savedLook } = await import('./look-choice.js'));
    game = startGame({
      canvas, stick: $('stick'), look: savedLook(),
      onLost: () => {
        for (const panel of panels()) panel.close();
        showMessage('The 3D view stopped', 'Your device paused the graphics. Reload the page to carry on.');
      },
    });
  } catch (error) {
    console.error(error);
    showMessage('The street did not load', 'Check your internet connection, then reload the page.');
    return;
  }

  const setCard = (open) => {
    card.hidden = !open;
    for (const button of corner) button.hidden = open;
    game.controls.setEnabled(!open);
    document.body.classList.toggle('walking', !open);
    (open ? start : canvas).focus({ preventScroll: true });
  };
  const style = createLookChoice({ game, choices: document.querySelectorAll('[data-look-choice]'), corner: lookButton });
  $('looks').hidden = false;
  lookButton.addEventListener('click', () => { style.other(); canvas.focus({ preventScroll: true }); });
  progress = createProgress();
  canDo = createCanDo(progress);
  $('can-open').hidden = false;
  sound = createSound(game.player);
  game.onFrame(sound.frame);
  speech = createSpeech({ onTalking: (talking) => sound.setTalking(talking) });
  speech.load('cafe'); // the first person you meet. The others load when you walk up to them
  // While talking or reading, walking stops and the other buttons step aside.
  const shared = {
    game, sound, speech, progress,
    canOffer: () => card.hidden && $('message').hidden && !busy(),
    onChange: (open) => {
      for (const button of corner) button.hidden = open;
      game.controls.setEnabled(!open);
      document.body.classList.toggle('walking', !open);
      if (!open) canvas.focus({ preventScroll: true });
    },
  };
  talk = createTalk(shared);
  reading = createReading(shared);
  writing = createWriting(shared);
  building = createBuilding(shared);
  createSpots({ ...shared, spots: [
    { place: SPOTS.write, words: 'Write letters', open: writing.open },
    { place: SPOTS.build, words: 'Build kanji', open: building.open },
  ] });
  start.textContent = 'Start walking';
  start.disabled = false;
  start.addEventListener('click', () => { sound.begin(); speech.begin(); setCard(false); canDo.hideWelcome(); });
  help.addEventListener('click', () => setCard(true));

  // Switch between following behind the player and seeing through their eyes.
  const switchView = () => {
    const following = game.view.toggle();
    viewButton.setAttribute('aria-label', following ? 'View: following behind. Switch to first person' : 'View: first person. Switch to following behind');
  };
  viewButton.addEventListener('click', () => { switchView(); canvas.focus({ preventScroll: true }); });
  const showSound = () => {
    soundButton.textContent = sound.on ? 'Sound on' : 'Sound off';
    soundButton.setAttribute('aria-pressed', sound.on);
  };
  const switchSound = () => { sound.toggle(); showSound(); };
  showSound();
  soundButton.addEventListener('click', () => { switchSound(); canvas.focus({ preventScroll: true }); });
  addEventListener('keydown', (e) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || !card.hidden || busy()) return;
    if (e.target.closest?.('input, textarea, select, [contenteditable]')) return;
    if (e.code === 'KeyV') switchView();
    if (e.code === 'KeyM') switchSound();
    if (e.code === 'KeyL') style.other();
  });
  start.focus({ preventScroll: true });

  if (debug.has('debug')) {
    window.kotodama = Object.assign(game, { sound, speech }); // for testing in the browser's console
    const { showDebug } = await import('./debug.js');
    showDebug(game, debug);
  }
}

boot();
