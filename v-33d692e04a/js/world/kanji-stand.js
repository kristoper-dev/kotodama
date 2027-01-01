// The kanji stand in the shrine yard: parts like 木 and 日 as wooden 3D objects, a frame to put them together in,
// and the finished kanji. It only shows things. The rules are in kanji.js, and the player's side is in build.js.
import { Kit } from './kit.js';
import * as THREE from '../three.js';
import { STROKES, SQUARE } from '../strokes.js';
import { follow, even } from '../stroke-check.js';
import { KANJI, PARTS } from '../kanji.js';

const STONE = 0x8f8b9c, DARK = 0x352d4a, WOOD = 0x7a4a35;
const COLORS = {
  wood: { body: 0xb0703f, face: 0xe2b47c, faceBatch: 'glow' },
  lit: { body: 0xc4762c, face: 0xffe79a, batch: 'glow', faceBatch: 'glow' },
  ghost: { body: 0x40384f, face: 0x5d526e },
};
const POINTS = 14; // along each stroke
const TOP = 0.5; // height of the stone
const FRAME = { size: 1.12, bottom: 1.02, z: 0.02 };
const LOOSE = { size: 0.46, bottom: TOP, z: 0.32, apart: 0.54 };
const DISPLAY = { size: 0.78, bottom: TOP + 0.46, z: -0.12, apart: 0.96 };
const MOVE_TIME = 0.6; // seconds
export const WORK = { width: 2.3, height: 1.8, middle: 1.35 }; // what the camera must show, in metres

const LOOSE_PARTS = Object.keys(PARTS);
const looseX = (part) => (LOOSE_PARTS.indexOf(part) - (LOOSE_PARTS.length - 1) / 2) * LOOSE.apart;

// The stone and the frame's posts, made with the rest of the shrine.
export function addKanjiStand(kit, p) {
  kit.box(p.w, TOP - 0.1, p.d, p.x, 0, p.z, STONE);
  kit.box(p.w + 0.12, 0.1, p.d + 0.12, p.x, TOP - 0.1, p.z, 0x9d98a9);
}

const shapes = new Map(); // a character's strokes as evenly spaced points
const shapeOf = (char) => {
  if (!shapes.has(char)) shapes.set(char, STROKES[char].map((d) => even(follow(d), POINTS)));
  return shapes.get(char);
};
// From the 109 square to metres. `x` is the middle and `bottom` the lowest edge.
const inMetres = (strokes, { x = 0, bottom, size }) => strokes.map((points) => points.map(([px, py]) => [x + (px / SQUARE - 0.5) * size, bottom + (1 - py / SQUARE) * size]));
const partShape = ({ kanji, strokes }, side) => (side ? shapeOf(kanji).slice(strokes) : shapeOf(kanji).slice(0, strokes));

// Leaves out points that lie on a straight line.
function fewer(points) {
  const [a, b] = [points[0], points.at(-1)], length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  let far = 0, at = 0;
  points.forEach((p, i) => { const d = Math.abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / length; if (d > far) { far = d; at = i; } });
  return far < 0.005 ? [a, b] : [...fewer(points.slice(0, at + 1)), ...fewer(points.slice(at)).slice(1)];
}

// Builds strokes as thick beams with a lighter face.
function addStrokes(kit, strokes, { width, depth, z, look: name }) {
  const { body, face, batch = 'matte', faceBatch = 'matte' } = COLORS[name];
  for (const points of strokes.map(fewer)) {
    for (const [w, d, dz, hex, look, part] of [[width, depth, 0, body, batch, 'stroke side'], [width * 0.74, 0.012, depth / 2, face, faceBatch, 'stroke face']]) {
      points.forEach(([x, y], i) => {
        kit.add(new THREE.CylinderGeometry(w / 2, w / 2, d, 10), hex, x, y, z + dz, { rx: Math.PI / 2, batch: look, part, whole: true });
        if (!i) return;
        const [px, py] = points[i - 1], length = Math.hypot(x - px, y - py);
        kit.add(new THREE.BoxGeometry(length, w, d), hex, (x + px) / 2, (y + py) / 2, z + dz, { rz: Math.atan2(y - py, x - px), batch: look, part, whole: true });
      });
    }
  }
}
const beam = (size) => ({ width: size * 0.078, depth: size * 0.1 });

export function makeKanjiStand(scene, p) {
  const group = new THREE.Group();
  group.position.set(p.x, 0, p.z);
  scene.add(group);

  const slots = {}; // the changing things on the stand, by name
  function set(name, build) {
    slots[name]?.removeFromParent();
    slots[name]?.traverse((part) => part.geometry?.dispose());
    delete slots[name];
    if (!build) return;
    const kit = new Kit();
    build(kit);
    slots[name] = kit.build(name);
    slots[name].traverse((part) => { part.castShadow = false; }); // the town's shadows are drawn once
    group.add(slots[name]);
  }

  set('loose', (kit) => {
    for (const part of LOOSE_PARTS) addStrokes(kit, inMetres(shapeOf(part), { x: looseX(part), ...LOOSE }), { ...beam(LOOSE.size), z: LOOSE.z, look: 'wood' });
  });

  let working = null; // { item, pieces: [{ from, to, t }], lit }
  let shown = null;

  function drawFrame() {
    const { size, bottom, z } = FRAME;
    set('frame', (kit) => {
      kit.box(size + 0.1, size + 0.1, 0.04, 0, bottom - 0.05, z - 0.13, DARK);
      for (const s of [-1, 1]) {
        kit.box(0.07, size + 0.2, 0.12, s * (size / 2 + 0.08), bottom - 0.1, z - 0.1, WOOD);
        kit.box(size + 0.3, 0.07, 0.12, 0, s > 0 ? bottom + size + 0.05 : bottom - 0.12, z - 0.1, WOOD);
        kit.box(0.07, bottom - TOP, 0.1, s * (size / 2 + 0.08), TOP, z - 0.1, WOOD);
      }
      if (working.pieces.length < 2) for (let i = 0; i < 6; i++) kit.box(0.012, 0.09, 0.01, -0.03, bottom + 0.05 + i * 0.185, z - 0.1, 0x6d6280);
    });
  }

  function drawPieces() {
    const { pieces, lit } = working, small = beam(LOOSE.size), big = beam(FRAME.size);
    set('pieces', pieces.length && ((kit) => {
      for (const { from, to, t } of pieces) {
        const s = t * t * (3 - 2 * t), mix = (a, b) => a + (b - a) * s;
        addStrokes(kit, from.map((points, i) => points.map((point, k) => [mix(point[0], to[i][k][0]), mix(point[1], to[i][k][1])])),
          { width: mix(small.width, big.width), depth: mix(small.depth, big.depth), z: mix(LOOSE.z, FRAME.z), look: lit ? 'lit' : 'wood' });
      }
    }));
  }

  return {
    // Starts with an empty frame for this kanji.
    begin(item) {
      working = { item, pieces: [], lit: false };
      set('display', null);
      set('ghost', null);
      drawFrame();
      drawPieces();
      shown = null;
    },
    // Moves a part from where it is into its place, changing to the shape it has in the finished kanji.
    put(part, side, from, atOnce) {
      const { pieces, item } = working;
      pieces.push({
        from: inMetres(shapeOf(part), from ? { x: from.x, bottom: from.y - LOOSE.size / 2, size: LOOSE.size } : { x: looseX(part), ...LOOSE }),
        to: inMetres(partShape(item, side), FRAME), t: atOnce ? 1 : 0,
      });
      set('ghost', null);
      drawFrame();
      drawPieces();
    },
    // A faint outline of the part that goes here.
    hint(side) { set('ghost', (kit) => addStrokes(kit, inMetres(partShape(working.item, side), FRAME), { width: beam(FRAME.size).width, depth: 0.02, z: FRAME.z - 0.08, look: 'ghost' })); },
    light() { working.lit = true; drawPieces(); },
    frame(dt) {
      if (!working?.pieces.some((piece) => piece.t < 1)) return;
      for (const piece of working.pieces) piece.t = Math.min(1, piece.t + dt / MOVE_TIME);
      drawPieces();
    },
    // Back to showing the finished kanji.
    end() {
      working = null;
      for (const name of ['frame', 'pieces', 'ghost', 'held']) set(name, null);
    },
    // `built` is a list of the kanji the player has built.
    show(built) {
      const key = built.join('');
      if (working || key === shown) return;
      shown = key;
      set('display', (kit) => KANJI.forEach(({ kanji }, i) => {
        const x = (i - (KANJI.length - 1) / 2) * DISPLAY.apart;
        kit.box(0.5, DISPLAY.bottom - TOP - 0.04, 0.34, x, TOP, DISPLAY.z, 0x7d7887);
        if (built.includes(kanji)) addStrokes(kit, inMetres(shapeOf(kanji), { x, ...DISPLAY }), { ...beam(DISPLAY.size), z: DISPLAY.z, look: 'lit' });
      }));
    },

    // --- Picking up and dropping. Places are [x, y] in metres on the stand, on an upright sheet through the loose parts. ---
    sheet: new THREE.Plane(new THREE.Vector3(0, 0, 1), -(p.z + LOOSE.z)),
    toStand: (point) => ({ x: point.x - p.x, y: point.y }),
    looseAt({ x, y }) {
      const reach = LOOSE.apart / 2;
      return LOOSE_PARTS.find((part) => Math.abs(x - looseX(part)) < reach && Math.abs(y - LOOSE.bottom - LOOSE.size / 2) < reach + 0.04) ?? null;
    },
    // 0 for the left side of the frame, 1 for the right, or null outside it. A little outside still counts.
    sideAt({ x, y }) {
      const { size, bottom } = FRAME;
      return Math.abs(x) < size / 2 + 0.2 && y > bottom - 0.05 && y < bottom + size + 0.25 ? Number(x > -0.02) : null;
    },
    // Shows the part the player is dragging, or nothing.
    hold(part, at) {
      if (part && !slots.held) set('held', (kit) => addStrokes(kit, inMetres(shapeOf(part), { bottom: -LOOSE.size / 2, size: LOOSE.size }), { ...beam(LOOSE.size), z: LOOSE.z + 0.06, look: 'wood' }));
      if (!part) set('held', null);
      else slots.held.position.set(at.x, at.y, 0);
    },
  };
}
