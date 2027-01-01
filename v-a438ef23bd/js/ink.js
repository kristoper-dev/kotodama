// The square sheet the player writes on: draws the letter, plays the stroke order, and collects what the finger or mouse draws.
// It knows nothing about which stroke is right. That is in stroke-check.js.
import { SQUARE } from './strokes.js';
import { even, follow } from './stroke-check.js';

const SVG = 'http://www.w3.org/2000/svg';
const WRITING_TIME = 13; // milliseconds for each unit of length, so long strokes take longer
const pause = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

// onStart() when the pen goes down, onStroke(points) when it comes up.
export function createInk(svg, { motion, onStart, onStroke }) {
  const make = (tag, attributes, parent) => {
    const el = document.createElementNS(SVG, tag);
    for (const [name, value] of Object.entries(attributes)) el.setAttribute(name, value);
    parent.append(el);
    return el;
  };
  svg.setAttribute('viewBox', `0 0 ${SQUARE} ${SQUARE}`);
  make('path', { class: 'cross', d: `M${SQUARE / 2} 4V${SQUARE - 4}M4 ${SQUARE / 2}H${SQUARE - 4}` }, svg);
  const guide = make('g', { class: 'guide' }, svg), ink = make('g', { class: 'ink' }, svg), help = make('g', { class: 'help' }, svg);
  const line = make('polyline', { class: 'live', points: '' }, svg);
  let pen = null, points = [], enabled = false, showing = 0;

  // --- Drawing with a finger or the mouse ---
  const spot = (e) => {
    const box = svg.getBoundingClientRect();
    return [((e.clientX - box.left) / box.width) * SQUARE, ((e.clientY - box.top) / box.height) * SQUARE];
  };
  const trail = () => line.setAttribute('points', points.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' '));
  function drop() { pen = null; points = []; trail(); }

  svg.addEventListener('pointerdown', (e) => {
    if (!enabled || pen !== null || e.button !== 0) return; // a second finger or a resting hand is left out
    e.preventDefault();
    pen = e.pointerId;
    try { svg.setPointerCapture(pen); } catch { /* it still works inside the square */ }
    points = [spot(e)];
    onStart();
    trail();
  });
  svg.addEventListener('pointermove', (e) => {
    if (e.pointerId !== pen) return;
    const now = spot(e), last = points.at(-1);
    if (Math.hypot(now[0] - last[0], now[1] - last[1]) < 0.6) return;
    points.push(now);
    trail();
  });
  svg.addEventListener('pointerup', (e) => {
    if (e.pointerId !== pen) return;
    const drawn = [...points, spot(e)];
    drop();
    onStroke(drawn);
  });
  svg.addEventListener('pointercancel', (e) => { if (e.pointerId === pen) drop(); });
  // Phones must not scroll, zoom, select or show a menu here. `touch-action: none` in style.css covers most of it.
  for (const type of ['touchstart', 'touchmove']) svg.addEventListener(type, (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
  svg.addEventListener('contextmenu', (e) => e.preventDefault());

  // --- Showing strokes ---
  function stopShowing() { showing++; help.replaceChildren(); }

  // Where the pen starts, with the stroke's number, and an arrow for the way to go.
  function start(d, number) {
    const [a, , , , b] = even(follow(d)), angle = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
    make('path', { class: 'arrow', d: 'M9 -3.6L15 0L9 3.6', transform: `translate(${a[0]} ${a[1]}) rotate(${angle})` }, help);
    make('circle', { class: 'dot', cx: a[0], cy: a[1], r: 6 }, help);
    make('text', { class: 'number', x: a[0], y: a[1] + 3 }, help).textContent = number;
  }

  // Plays strokes from `from` up to `to`, one after the other. Gives true when it was not interrupted.
  async function play(strokes, from = 0, to = strokes.length) {
    stopShowing();
    const mine = showing;
    for (let i = from; i < to; i++) {
      const path = make('path', { class: 'moving', d: strokes[i], pathLength: 1 }, help);
      start(strokes[i], i + 1);
      if (!motion.reduced) {
        const time = 260 + path.getTotalLength() * WRITING_TIME;
        path.animate([{ strokeDasharray: '0 2' }, { strokeDasharray: '1 2' }], { duration: time, easing: 'ease-in-out', fill: 'backwards' });
        await pause(time);
      }
      await pause(motion.reduced ? 900 : 260);
      if (mine !== showing) return false;
    }
    await pause(350);
    if (mine !== showing) return false;
    stopShowing();
    return true;
  }

  const fill = (group, strokes) => group.replaceChildren(...strokes.map((d) => make('path', { d }, group)));
  return {
    // The pale letter underneath, or [] for none, and the strokes already written.
    draw({ pale, written }) { fill(guide, pale); fill(ink, written); },
    // Marks where the next stroke starts. With `whole` the stroke itself is shown too.
    mark(d, number, whole) {
      stopShowing();
      if (whole) make('path', { class: 'next', d }, help);
      start(d, number);
    },
    play,
    clearHelp: stopShowing,
    setEnabled(on) { enabled = on; svg.classList.toggle('off', !on); if (!on) drop(); },
  };
}
