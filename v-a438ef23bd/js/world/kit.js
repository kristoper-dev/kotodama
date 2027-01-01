// A small modelling kit. Every model in the game is made from these few shapes.
// All shapes are joined into a few big meshes, which is what keeps the game fast on a phone.
//
// `y` always means the BOTTOM of a shape, so things are easy to stand on the ground.
// A shape can belong to one look only: { look: 'print' } or { look: 'evening' }.
// Each shape also gets a number, so the print can draw a line where one shape meets another (see print.js).
// Shapes with the same `part` share their number, so no line is drawn between them, only along the edges.
// With `whole` too there is no line inside them at all, as for the strokes of a face.
import * as THREE from '../three.js';
import { paint, currentLook, onLook } from './paint.js';
import { printMaterials } from './print.js';

const color = new THREE.Color();
const ROW_OF_TILES = 0x5d526e; // named, like every colour, by its evening value
const ROUND_FROM = 0.14; // metres. Bigger balls are drawn rounder in the print, where only their outline shows

export class Kit {
  // `rounded` gives posts more sides in the print, for people, whose outline is seen up close.
  constructor({ rounded = false } = {}) {
    this.rounded = rounded;
    this.batches = { matte: [], glow: [], glass: [] };
    this.stack = [new THREE.Matrix4()];
    this.count = 0;
  }

  // Build something in its own local space, placed at x, y, z and turned by ry.
  at(x, y, z, ry, build) {
    const place = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z);
    this.stack.push(this.stack.at(-1).clone().multiply(place));
    build();
    this.stack.pop();
  }

  add(geometry, hex, x, y, z, { rx = 0, ry = 0, rz = 0, batch = 'matte', look = null, part = null, whole = false } = {}) {
    const flat = geometry.index ? geometry.toNonIndexed() : geometry;
    if (!flat.attributes.normal) flat.computeVertexNormals();
    const marks = lineNumbers(geometry.type, flat.attributes.normal.array, part ?? ++this.count, whole);
    const local = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z);
    flat.applyMatrix4(this.stack.at(-1).clone().multiply(local));
    this.batches[batch].push({ positions: flat.attributes.position.array, normals: flat.attributes.normal.array, marks, hex, look });
  }

  box(w, h, d, x, y, z, hex, options) {
    this.add(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), hex, x, y, z, options);
  }

  // A cylinder, cone (rTop = 0) or post, with few sides for the low-poly look.
  post(rTop, rBottom, h, x, y, z, hex, options = {}) {
    if (this.rounded && !options.look && Math.max(rTop, rBottom) >= 0.05) {
      this.post(rTop, rBottom, h, x, y, z, hex, { ...options, look: 'evening' });
      this.post(rTop, rBottom, h, x, y, z, hex, { ...options, look: 'print', sides: 16 });
      return;
    }
    this.add(new THREE.CylinderGeometry(rTop, rBottom, h, options.sides ?? 8).translate(0, h / 2, 0), hex, x, y, z, options);
  }

  ball(r, x, y, z, hex, options = {}) {
    if (!options.look && r >= ROUND_FROM && (options.detail ?? 1) < 2) {
      this.ball(r, x, y, z, hex, { ...options, look: 'evening' });
      this.ball(r, x, y, z, hex, { ...options, look: 'print', detail: r < 0.6 ? 2 : 3 });
      return;
    }
    const g = new THREE.IcosahedronGeometry(r, options.detail ?? 1);
    g.scale(options.sx ?? 1, options.sy ?? 1, options.sz ?? 1);
    this.add(g, hex, x, y, z, options);
  }

  // A pitched roof. The ridge runs along x.
  gable(w, h, d, x, y, z, hex, options) {
    const a = [-w / 2, 0, d / 2], b = [w / 2, 0, d / 2], c = [w / 2, 0, -d / 2], e = [-w / 2, 0, -d / 2];
    const r1 = [-w / 2, h, 0], r2 = [w / 2, h, 0];
    const faces = [a, b, r2, a, r2, r1, c, e, r1, c, r1, r2, b, c, r2, e, a, r1, a, e, c, a, c, b];
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(faces.flat(), 3));
    const part = `roof ${++this.count}`;
    this.add(g, hex, x, y, z, { ...options, part });
    if (w < 5) return;
    // In the print, pale rows of tiles run down big roofs.
    const slope = Math.atan2(h, d / 2), length = Math.hypot(h, d / 2), rows = Math.round(w / 0.42);
    for (const s of [-1, 1]) {
      for (let i = 1; i < rows; i++) {
        const tile = new THREE.PlaneGeometry(0.07, length).rotateX(-Math.PI / 2);
        this.add(tile, ROW_OF_TILES, x + (i / rows - 0.5) * w, y + h / 2 + 0.015, z + (s * d) / 4, { rx: s * slope, look: 'print', part });
      }
    }
  }

  // A four-sided sloping roof with a flat top.
  hip(w, d, h, top, x, y, z, hex, options) {
    const g = new THREE.CylinderGeometry(top * Math.SQRT1_2, Math.SQRT1_2, h, 4).rotateY(Math.PI / 4);
    g.scale(w, 1, d).translate(0, h / 2, 0);
    this.add(g, hex, x, y, z, options);
  }

  // Turns everything added so far into finished meshes.
  build(name) {
    const group = new THREE.Group();
    group.name = name;
    for (const [batch, added] of Object.entries(this.batches)) {
      if (!added.length) continue;
      // Shapes for one look only go at the ends, so each look draws one unbroken piece of the list.
      const only = (look) => added.filter((s) => s.look === look);
      const shapes = [...only('evening'), ...only(null), ...only('print')];
      const count = (list) => list.reduce((n, s) => n + s.positions.length / 3, 0);
      const total = count(shapes), early = count(only('evening')), late = count(only('print'));
      const positions = new Float32Array(total * 3), marks = new Int8Array(total * 4);
      let at = 0;
      for (const s of shapes) {
        positions.set(s.positions, at * 3);
        for (let i = 0; i < s.marks.length; i++, at++) {
          for (let k = 0; k < 3; k++) marks[at * 4 + k] = Math.round(s.normals[i * 3 + k] * 127);
          marks[at * 4 + 3] = s.marks[i];
        }
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(total * 3), 3));
      geometry.setAttribute('mark', new THREE.BufferAttribute(marks, 4, true));
      geometry.computeVertexNormals();
      const runs = shapes.map((s) => [s.hex, s.marks.length]);
      onLook((look) => {
        colorIn(geometry.attributes.color, runs);
        if (look === 'evening') geometry.setDrawRange(0, total - late);
        else geometry.setDrawRange(early, total - early);
      }, geometry);
      const mesh = new THREE.Mesh(geometry);
      mesh.name = `${name}-${batch}`;
      mesh.userData.batch = batch;
      mesh.castShadow = mesh.receiveShadow = batch === 'matte';
      if (batch === 'glass') mesh.renderOrder = 2;
      group.add(mesh);
    }
    return dressKit(group);
  }
}

function colorIn(attribute, runs) {
  let at = 0;
  for (const [hex, count] of runs) {
    color.setHex(paint(hex));
    for (let i = 0; i < count; i++) color.toArray(attribute.array, at++ * 3);
  }
  attribute.needsUpdate = true;
}

// A number from 1 to 127 for each corner: one for each flat side of a shape, and one for everything round.
// Numbers that follow each other are far apart, so neighbours get a clear line between them.
function lineNumbers(type, normals, part, whole) {
  const marks = new Int8Array(normals.length / 3);
  const shape = typeof part === 'string' ? [...part].reduce((n, ch) => n * 31 + ch.charCodeAt(0), 7) % 997 : part;
  for (let i = 0; i < marks.length; i++) {
    const [x, y, z] = [normals[i * 3], normals[i * 3 + 1], normals[i * 3 + 2]];
    let side = 0;
    if (whole || type === 'IcosahedronGeometry' || type === 'TorusGeometry') side = 0;
    else if (type === 'CylinderGeometry') side = y > 0.99 ? 1 : y < -0.99 ? 2 : 0;
    else side = Math.abs(y) > 0.3 ? (y > 0 ? 1 : 2) : Math.abs(x) > Math.abs(z) ? 3 : 4;
    marks[i] = 1 + Math.floor(126 * ((shape * 0.618034 + side * 0.2137) % 1));
  }
  return marks;
}

const EVENING = {
  matte: new THREE.MeshLambertMaterial({ vertexColors: true }),
  glow: new THREE.MeshBasicMaterial({ vertexColors: true }), // lit windows, lamps, signs
  glass: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.13, depthWrite: false }),
};
const PRINT = printMaterials();

// Gives models made here the materials of the look that is on. Needed again after the look changes, and for copies.
export function dressKit(object) {
  const materials = currentLook() === 'evening' ? EVENING : PRINT;
  object.traverse((part) => { if (part.userData.batch) part.material = materials[part.userData.batch]; });
  return object;
}

// Random numbers that come out the same every time, so the town never changes.
export function seeded(seed) {
  let n = seed * 7919 + 17;
  return () => {
    n = (n * 16807) % 2147483647;
    return n / 2147483647;
  };
}
