// The game itself: sets up the picture, then runs once per frame.
import * as THREE from './three.js';
import { createTown } from './world/town.js';
import { createControls } from './controls.js';
import { createPlayer } from './player.js';
import { createView } from './view.js';
import { makeHero } from './world/hero.js';
import { makeThings } from './world/things.js';
import { buildSolids } from './collision.js';
import { createVisit } from './visit.js';
import { createSharpness } from './sharpness.js';
import { LOOKS } from './looks.js';
import { dressKit } from './world/kit.js';
import { currentLook, setLook } from './world/paint.js';
import { createPress } from './world/print.js';

const TONES = { evening: THREE.NeutralToneMapping, print: THREE.NoToneMapping }; // the print's inks come out exactly as listed

export function startGame({ canvas, stick, look, onLost }) {
  if (LOOKS[look]) setLook(look);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = TONES[currentLook()];
  renderer.info.autoReset = false; // the print draws in two steps, and both count
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false; // nothing that casts a shadow moves, so draw shadows once
  renderer.shadowMap.needsUpdate = true;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 400);

  const motion = { reduced: false };
  const wantsLess = matchMedia('(prefers-reduced-motion: reduce)');
  const readMotion = () => { motion.reduced = wantsLess.matches; };
  wantsLess.addEventListener('change', readMotion);
  readMotion();

  const town = createTown(scene);
  const controls = createControls(canvas, stick);
  const solids = buildSolids();
  const player = createPlayer(controls, solids);
  const hero = makeHero();
  scene.add(hero.group);
  const things = makeThings(scene, town.people, hero);
  const view = createView(camera, player, hero, solids, motion);
  const sharpness = createSharpness(renderer);
  const press = createPress(renderer);

  function changeLook(next) {
    if (!LOOKS[next] || next === currentLook()) return;
    setLook(next);
    dressKit(scene);
    renderer.toneMapping = TONES[next];
    renderer.shadowMap.needsUpdate = true;
    if (next !== 'print') press.rest();
    sharpness.reset();
  }
  function draw() {
    renderer.info.reset();
    if (currentLook() === 'print') press.render(scene, camera);
    else renderer.render(scene, camera);
  }

  function resize() {
    const width = canvas.clientWidth || 1, height = canvas.clientHeight || 1;
    camera.aspect = width / height;
    // Tall phone screens get a taller view, so the street does not feel like a tunnel.
    const wide = THREE.MathUtils.degToRad(52);
    const needed = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(wide / 2) / camera.aspect));
    camera.fov = Math.min(80, Math.max(60, needed));
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  }
  new ResizeObserver(resize).observe(canvas);
  resize();

  let last = performance.now();
  let time = 0;
  const everyFrame = new Set();
  // If an extra such as reading or sound breaks, drop it and keep the street moving.
  function runExtras(dt) {
    for (const run of everyFrame) {
      try { run(dt); } catch (error) { console.error(error); everyFrame.delete(run); }
    }
  }
  renderer.setAnimationLoop((now) => {
    const elapsed = Math.max(0, now - last) / 1000;
    last = now;
    const dt = Math.min(elapsed, 0.1); // after a pause, carry on gently
    time += dt;
    player.update(dt);
    runExtras(dt);
    hero.update(player, dt);
    view.update(dt);
    town.update(time, motion.reduced);
    draw();
    sharpness.frame(elapsed);
  });

  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    renderer.setAnimationLoop(null);
    controls.setEnabled(false);
    onLost();
  });

  const onFrame = (run) => everyFrame.add(run);
  const visit = createVisit({ player, people: town.people, hero, view, things, renderer, motion, onFrame });

  // What later items need: the player's place, the people, and a way to pause walking.
  return { canvas, player, hero, solids, view, people: town.people, things, signs: town.signs, controls, renderer, scene, camera, motion, visit, onFrame,
    look: { get now() { return currentLook(); }, change: changeLook, print: press.settings, sharpness, draw } };
}
