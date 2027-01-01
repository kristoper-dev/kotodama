// Lets the player choose how the game is drawn, and remembers it on this device.
// It is kept apart from saved progress (progress.js), which it never touches.
import { DEFAULT_LOOK, LOOKS } from './looks.js';

const SAVED = 'kotodama-look';

export function savedLook() {
  try {
    const name = localStorage.getItem(SAVED);
    return Object.hasOwn(LOOKS, name) ? name : DEFAULT_LOOK;
  } catch { return DEFAULT_LOOK; } // storage is blocked
}

// `choices` are buttons with the look's name in `data-look-choice`. `corner` is one button that goes back and forth.
export function createLookChoice({ game, choices, corner }) {
  function show() {
    const now = game.look.now;
    document.documentElement.dataset.look = now; // the panels' colours follow, see style.css
    for (const button of choices) button.setAttribute('aria-pressed', button.dataset.lookChoice === now);
    corner.textContent = now === 'print' ? 'Style: new' : 'Style: old';
    corner.setAttribute('aria-label', `${corner.textContent}. Switch to the ${now === 'print' ? 'old' : 'new'} style`);
  }
  function choose(name) {
    game.look.change(name);
    show();
    try { localStorage.setItem(SAVED, name); } catch { /* not remembered, still works */ }
  }
  for (const button of choices) button.addEventListener('click', () => choose(button.dataset.lookChoice));
  show();
  return { choose, other() { choose(game.look.now === 'print' ? 'evening' : 'print'); } };
}
