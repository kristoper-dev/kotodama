// Turns keyboard, mouse, trackpad and touch into one simple set of numbers.
// Nothing else in the game needs to know which device is being used.

const MOUSE_SENSITIVITY = 0.0042; // radians per pixel dragged
const TOUCH_SENSITIVITY = 0.0062;
const STICK_RADIUS = 46; // pixels
const STICK_DEAD_ZONE = 0.12;

const KEYS = {
  KeyW: 'forward', ArrowUp: 'forward', KeyS: 'back', ArrowDown: 'back',
  KeyA: 'left', KeyD: 'right',
  ArrowLeft: 'turnLeft', ArrowRight: 'turnRight', KeyQ: 'turnLeft', KeyE: 'turnRight',
  ShiftLeft: 'run', ShiftRight: 'run',
};

const isTyping = (el) => el?.closest?.('input, textarea, select, [contenteditable]');

export function createControls(surface, stickEl) {
  const knob = stickEl.querySelector('.knob');
  const held = new Map(); // key code -> action
  const tapped = new Set(); // actions pressed since the last frame, so quick taps still count
  const stick = { id: null, startX: 0, startY: 0, x: 0, y: 0 };
  const look = { id: null, lastX: 0, lastY: 0, x: 0, y: 0 };
  let enabled = false;

  function release() {
    held.clear();
    tapped.clear();
    look.id = null;
    look.x = look.y = 0;
    endStick();
  }

  function endStick() {
    stick.id = null;
    stick.x = stick.y = 0;
    knob.style.transform = '';
    stickEl.style.left = stickEl.style.top = stickEl.style.bottom = '';
    stickEl.classList.remove('active');
  }

  addEventListener('keydown', (e) => {
    const action = KEYS[e.code];
    if (!enabled || !action || e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target)) return;
    held.set(e.code, action);
    tapped.add(action);
    e.preventDefault();
  });
  addEventListener('keyup', (e) => {
    held.delete(e.code);
    if (e.key === 'Meta') held.clear(); // macOS drops key-ups while Command is held
  });
  addEventListener('blur', release);
  document.addEventListener('visibilitychange', release);

  surface.addEventListener('pointerdown', (e) => {
    if (!enabled) return;
    const box = surface.getBoundingClientRect();
    const x = e.clientX - box.left, y = e.clientY - box.top;
    if (e.pointerType === 'touch') {
      document.body.classList.add('touch');
      // Lower left is for walking. Everywhere else is for looking.
      if (stick.id === null && x < box.width * 0.5 && y > box.height * 0.45) {
        stick.id = e.pointerId;
        stick.startX = e.clientX;
        stick.startY = e.clientY;
        stickEl.style.left = `${x}px`;
        stickEl.style.top = `${y}px`;
        stickEl.style.bottom = 'auto';
        stickEl.classList.add('active');
        return;
      }
    } else if (e.button !== 0) return;
    if (look.id !== null) return;
    look.id = e.pointerId;
    look.lastX = e.clientX;
    look.lastY = e.clientY;
  });

  addEventListener('pointermove', (e) => {
    if (e.pointerId === stick.id) {
      let dx = e.clientX - stick.startX, dy = e.clientY - stick.startY;
      const length = Math.hypot(dx, dy);
      if (length > STICK_RADIUS) { dx *= STICK_RADIUS / length; dy *= STICK_RADIUS / length; }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      const tilt = Math.min(1, length / STICK_RADIUS);
      const live = tilt < STICK_DEAD_ZONE ? 0 : 1;
      stick.x = (dx / STICK_RADIUS) * live;
      stick.y = (dy / STICK_RADIUS) * live;
    } else if (e.pointerId === look.id) {
      if (e.pointerType === 'mouse' && e.buttons === 0) { look.id = null; return; }
      const sensitivity = e.pointerType === 'touch' ? TOUCH_SENSITIVITY : MOUSE_SENSITIVITY;
      look.x -= (e.clientX - look.lastX) * sensitivity;
      look.y -= (e.clientY - look.lastY) * sensitivity;
      look.lastX = e.clientX;
      look.lastY = e.clientY;
    }
  });

  function pointerEnd(e) {
    if (e.pointerId === stick.id) endStick();
    if (e.pointerId === look.id) look.id = null;
  }
  addEventListener('pointerup', pointerEnd);
  addEventListener('pointercancel', pointerEnd);
  surface.addEventListener('contextmenu', (e) => e.preventDefault());

  return {
    setEnabled(on) { enabled = on; if (!on) release(); },

    // Called once per frame. Looking is "how far since last time", so it resets.
    read() {
      const actions = new Set([...held.values(), ...tapped]);
      tapped.clear();
      const on = (name) => (actions.has(name) ? 1 : 0);
      let strafe = on('right') - on('left') + stick.x;
      let forward = on('forward') - on('back') - stick.y;
      const length = Math.hypot(strafe, forward);
      if (length > 1) { strafe /= length; forward /= length; }
      const result = {
        strafe, forward, turn: on('turnRight') - on('turnLeft'), run: actions.has('run'),
        lookX: look.x, lookY: look.y,
      };
      look.x = look.y = 0;
      return result;
    },
  };
}
