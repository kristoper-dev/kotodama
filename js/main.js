// Starts the page: checks that 3D works, loads the game, and runs the start card.
const $ = (id) => document.getElementById(id);
const card = $('card'), canvas = $('view'), start = $('start'), help = $('help'), viewButton = $('view-button');

function showMessage(title, text) {
  $('message-title').textContent = title;
  $('message-text').textContent = text;
  $('message').hidden = false;
  $('talk').hidden = $('talk-offer').hidden = true;
  card.hidden = help.hidden = viewButton.hidden = $('stick').hidden = true;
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
  let game, talk, createTalk;
  try {
    const { startGame } = await import('./game.js');
    ({ createTalk } = await import('./talk.js'));
    game = startGame({
      canvas, stick: $('stick'),
      onLost: () => {
        talk?.close();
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
    help.hidden = viewButton.hidden = open;
    game.controls.setEnabled(!open);
    document.body.classList.toggle('walking', !open);
    (open ? start : canvas).focus({ preventScroll: true });
  };
  // While talking, walking stops and the other buttons step aside.
  talk = createTalk({
    game,
    canOffer: () => card.hidden && $('message').hidden,
    onChange: (talking) => {
      help.hidden = viewButton.hidden = talking;
      game.controls.setEnabled(!talking);
      document.body.classList.toggle('walking', !talking);
      if (!talking) canvas.focus({ preventScroll: true });
    },
  });
  start.textContent = 'Start walking';
  start.disabled = false;
  start.addEventListener('click', () => setCard(false));
  help.addEventListener('click', () => setCard(true));

  // Switch between following behind the player and seeing through their eyes.
  const switchView = () => {
    const following = game.view.toggle();
    viewButton.setAttribute('aria-label', following ? 'View: following behind. Switch to first person' : 'View: first person. Switch to following behind');
  };
  viewButton.addEventListener('click', () => { switchView(); canvas.focus({ preventScroll: true }); });
  addEventListener('keydown', (e) => {
    if (e.code !== 'KeyV' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || !card.hidden || talk.isOpen) return;
    if (!e.target.closest?.('input, textarea, select, [contenteditable]')) switchView();
  });
  start.focus({ preventScroll: true });

  if (debug.has('debug')) {
    window.kotodama = game; // for testing in the browser's console
    const { showDebug } = await import('./debug.js');
    showDebug(game);
  }
}

boot();
