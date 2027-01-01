// The smaller things: ground, crossing, power poles, vending machines, trees, stone lanterns.
import * as THREE from '../three.js';
import { STREET, SHRINE, PROPS } from '../layout.js';
import { seeded } from './kit.js';
import { keepLines } from './print.js';
import { onLook, tinted } from './paint.js';
import { addWritingBoard } from './writing-board.js';
import { addKanjiStand } from './kanji-stand.js';

const G = { batch: 'glow' };

export function addGround(kit) {
  const { halfWidth, roadHalfWidth, south, north } = STREET;
  const length = south - north, middle = (south + north) / 2;
  const walk = halfWidth - roadHalfWidth;
  kit.box(140, 0.1, 140, 0, -0.2, -5, 0x3c4250); // land beyond the street
  kit.box(roadHalfWidth * 2, 0.1, length + 14, 0, -0.1, middle + 7, 0x4d4d62);
  for (const s of [-1, 1]) {
    const x = s * (roadHalfWidth + walk / 2);
    // The print draws lines where things meet, so there the pavement stops at the kerb instead of running under it.
    kit.box(walk, 0.18, length, x, -0.1, middle, 0x77738a, { look: 'evening' });
    kit.box(walk - 0.14, 0.18, length, x + s * 0.07, -0.1, middle, 0x77738a, { look: 'print' });
    kit.box(0.14, 0.2, length, s * (roadHalfWidth + 0.07), -0.1, middle, 0x9a96a8);
    kit.box(0.11, 0.012, length, s * (roadHalfWidth - 0.35), 0, middle, 0xb9b6c8);
    for (let z = south - 1.5; z > north; z -= 1.5) kit.box(walk - 0.14, 0.01, 0.03, x + s * 0.07, 0.078, z, 0x625e76);
  }
  for (const z of [13, -7]) kit.post(0.36, 0.36, 0.01, 0.7, 0, z, 0x3b3b4e, { sides: 14 });
  kit.box(STREET.roadHalfWidth * 2, 0.012, 0.35, 0, 0, 25.1, 0xb9b6c8); // stop line
  kit.box(SHRINE.halfWidth * 2, 0.1, SHRINE.south - SHRINE.north, 0, -0.1, (SHRINE.south + SHRINE.north) / 2, 0x7e7888);
}

export function addCrossing(kit) {
  // Lowered barriers, warning posts, and the tracks behind them.
  for (const s of [-1, 1]) {
    kit.box(0.5, 1.15, 0.5, s * 4.5, 0, 26.45, 0x4d4d62);
    kit.box(0.5, 0.14, 0.52, s * 4.5, 0.7, 26.45, 0xf0bf3a);
    kit.post(0.07, 0.07, 3.2, s * 4.5, 1.1, 26.6, 0xe3c14c);
    for (const lean of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        const t = (i - 2) * 0.24;
        kit.box(0.25, 0.17, 0.05, s * 4.5 + t * 0.8, 3.75 + t * 0.6 * lean, 26.5 - 0.02 * lean, i % 2 ? 0x2d2a36 : 0xf0bf3a, { rz: lean * 0.64 });
      }
    }
    kit.box(0.9, 0.36, 0.1, s * 4.5, 2.75, 26.5, 0x25232e);
    for (const l of [-1, 1]) kit.ball(0.13, s * 4.5 + l * 0.25, 2.93, 26.42, l === s ? 0xff5a48 : 0x5b2a30, { ...G, sz: 0.5 });
  }
  for (let i = 0; i < 18; i++) kit.box(0.5, 0.1, 0.08, -4.25 + i * 0.5, 0.98, 26.35, i % 2 ? 0x2d2a36 : 0xf0bf3a);
  kit.box(44, 0.12, 4.4, 0, -0.12, 30, 0x6a6470);
  for (let i = 0; i < 44; i++) kit.box(0.24, 0.1, 2.3, -21.5 + i, 0, 30, 0x54423f);
  // The station platform across the tracks: on the left as you walk down from the shrine.
  kit.box(16, 0.62, 2.6, 13, 0, 33.4, 0x85819a);
  kit.box(16, 0.03, 0.3, 13, 0.62, 32.4, 0xf0bf3a);
  for (const x of [6.5, 11, 15.5]) kit.box(0.16, 2.5, 0.16, x, 0.62, 33.9, 0x4d5a66);
  kit.box(14, 0.16, 2.8, 12.5, 3.12, 33.5, 0x3d4866);
  kit.box(13, 0.05, 0.14, 12.5, 3.06, 33.2, 0xfff0c4, G);
  kit.box(2.6, 0.6, 0.08, 7.4, 2.2, 33.0, 0xeaf6ff, G);
  kit.box(2.6, 0.14, 0.09, 7.4, 2.2, 32.99, 0x3f7fc4, G);
  kit.box(1.8, 0.1, 0.45, 8.9, 1.05, 34.2, 0x4a8fa8);
  for (const s of [-1, 1]) kit.box(44, 0.12, 0.09, 0, 0.1, 30 + s * 0.6, 0xb4b7c6);
}

const makers = {
  writingBoard: addWritingBoard,
  kanjiStand: addKanjiStand,
  pole(kit, p) {
    const s = Math.sign(p.x);
    kit.post(0.11, 0.16, 7.6, p.x, 0, p.z, 0x767283);
    kit.box(1.7, 0.12, 0.12, p.x, 6.9, p.z, 0x5b586a);
    kit.box(1.3, 0.12, 0.12, p.x, 6.2, p.z, 0x5b586a);
    kit.post(0.24, 0.24, 0.8, p.x + s * 0.42, 5.2, p.z, 0x8b8798);
    for (let i = 0; i < 3; i++) kit.box(0.34, 0.22, 0.34, p.x, 0.8 + i * 0.44, p.z, i % 2 ? 0x2d2a36 : 0xe2b53a);
    // Street lamp, reaching over the road.
    kit.box(1.1, 0.07, 0.07, p.x - s * 0.55, 4.75, p.z, 0x5b586a);
    kit.box(0.6, 0.1, 0.24, p.x - s * 1.1, 4.66, p.z, 0x5b586a);
    kit.box(0.52, 0.06, 0.19, p.x - s * 1.1, 4.61, p.z, 0xfff0c4, G);
  },
  vending(kit, p) {
    kit.at(p.x, 0.08, p.z, p.x > 0 ? -Math.PI / 2 : Math.PI / 2, () => {
      kit.box(1.02, 1.85, 0.7, 0, 0, 0, p.color);
      kit.box(0.86, 0.95, 0.03, 0, 0.75, 0.36, 0xeaf6ff, G);
      const cans = [0xd9483b, 0x3f9a8f, 0xf2b63c, 0x4a74c9, 0x7a4a35, 0x8fbf5a];
      for (let row = 0; row < 3; row++) {
        for (let i = 0; i < 6; i++) {
          kit.post(0.045, 0.045, 0.19, -0.35 + i * 0.14, 0.81 + row * 0.3, 0.41, cans[(i * 5 + row * 2) % 6], { ...G, sides: 6 });
        }
        kit.box(0.8, 0.03, 0.03, 0, 0.77 + row * 0.3, 0.4, 0x8fb0c4, G);
      }
      kit.box(0.62, 0.22, 0.04, -0.06, 0.24, 0.36, 0x25232e);
      kit.box(0.1, 0.16, 0.04, 0.36, 0.52, 0.36, 0xffd97a, G);
    });
  },
  planter(kit, p) {
    kit.box(p.w, 0.45, p.d, p.x, 0.08, p.z, 0x7a4a35);
    for (let i = 0; i < 4; i++) {
      kit.ball(0.27, p.x, 0.68 + (i % 2) * 0.08, p.z - p.d / 2 + 0.2 + i * 0.3, i % 2 ? 0x4c7a55 : 0x5f8a50, { detail: 0 });
      kit.ball(0.08, p.x - Math.sign(p.x) * 0.2, 0.9, p.z - p.d / 2 + 0.2 + i * 0.3, i % 2 ? 0xf0a0a8 : 0xf3d06a, { detail: 0 });
    }
  },
  menuBoard(kit, p) {
    kit.at(p.x, 0.08, p.z, Math.PI / 2, () => {
      kit.box(0.62, 1.0, 0.05, 0, 0, 0.2, 0x8a5534, { rx: -0.12 });
      kit.box(0.62, 1.0, 0.05, 0, 0, -0.2, 0x8a5534, { rx: 0.12 });
    });
  },
  bicycle(kit, p) {
    kit.at(p.x, 0.08, p.z, Math.PI / 2, () => {
      for (const s of [-1, 1]) {
        kit.add(new THREE.TorusGeometry(0.31, 0.025, 5, 14), 0x25232e, s * 0.52, 0.33, 0, { look: 'evening' });
        kit.add(new THREE.TorusGeometry(0.31, 0.022, 6, 32), 0x25232e, s * 0.52, 0.33, 0, { look: 'print' });
        kit.box(0.6, 0.012, 0.012, s * 0.52, 0.33, 0, 0xb4b7c6);
        kit.box(0.012, 0.6, 0.012, s * 0.52, 0.03, 0, 0xb4b7c6);
      }
      kit.box(0.05, 0.6, 0.05, -0.2, 0.3, 0, 0x4a8fa8, { rz: 0.2 });
      kit.box(0.05, 0.72, 0.05, 0.5, 0.33, 0, 0x4a8fa8, { rz: 0.18 });
      kit.box(0.62, 0.05, 0.05, 0.08, 0.5, 0, 0x4a8fa8, { rz: 0.25 });
      kit.box(0.34, 0.04, 0.04, -0.36, 0.33, 0, 0x4a8fa8);
      kit.box(0.28, 0.07, 0.16, -0.32, 0.88, 0, 0x33293a);
      kit.box(0.05, 0.05, 0.5, 0.37, 1.04, 0, 0x33293a);
      kit.box(0.28, 0.24, 0.34, 0.62, 0.78, 0, 0xb08a5a);
    });
  },
  stoneLantern(kit, p) {
    const stone = 0x918da0, six = { sides: 6, faceted: true }; // stone lanterns really have six sides
    kit.post(0.36, 0.42, 0.28, p.x, 0, p.z, stone, six);
    kit.post(0.15, 0.18, 0.95, p.x, 0.28, p.z, stone, six);
    kit.post(0.36, 0.24, 0.18, p.x, 1.23, p.z, stone, six);
    kit.post(0.23, 0.23, 0.34, p.x, 1.41, p.z, 0xffcb7a, { ...G, sides: 6 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      kit.box(0.07, 0.34, 0.07, p.x + Math.sin(a) * 0.23, 1.41, p.z + Math.cos(a) * 0.23, stone, { ry: a });
    }
    kit.post(0.1, 0.52, 0.32, p.x, 1.75, p.z, 0x6d6a80, six);
    kit.ball(0.1, p.x, 2.12, p.z, 0x6d6a80, { sy: 1.3 });
  },
  offeringBox(kit, p) {
    kit.box(p.w, 0.75, p.d, p.x, 0, p.z, 0x7a4a35);
    kit.box(p.w + 0.12, 0.08, p.d + 0.12, p.x, 0.75, p.z, 0x5c382b);
    for (let i = 0; i < 9; i++) kit.box(0.07, 0.06, p.d - 0.1, p.x - 0.68 + i * 0.17, 0.83, p.z, 0x94603f);
  },
  washBasin(kit, p) {
    kit.box(p.w - 0.5, 0.65, p.d - 0.4, p.x, 0, p.z, 0x85819a);
    kit.box(p.w - 0.75, 0.02, p.d - 0.65, p.x, 0.65, p.z, 0x6fa8bd, G);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) kit.box(0.12, 2.3, 0.12, p.x + sx * (p.w / 2 - 0.08), 0, p.z + sz * (p.d / 2 - 0.08), 0x7a4a35);
    kit.gable(p.w + 0.9, 0.75, p.d + 1.1, p.x, 2.3, p.z, 0x3f5a62);
    for (let i = 0; i < 3; i++) kit.box(0.05, 0.04, 0.75, p.x - 0.4 + i * 0.36, 0.69, p.z, 0xc9a474);
  },
  pine(kit, p) {
    kit.post(0.16, 0.3, 2.2, p.x, 0, p.z, 0x5c4038, { sides: 6, look: 'evening' });
    for (let i = 0; i < 4; i++) kit.post(0.12, 1.75 - i * 0.36, 1.7, p.x, 1.6 + i * 1.05, p.z, [0x2f5a50, 0x35645a][i % 2], { sides: 7, ry: i, look: 'evening' });
    // In the print: a bent trunk with flat clouds of needles, as pines are drawn there.
    const print = { look: 'print', part: `trunk ${p.x}`, whole: true };
    kit.at(p.x, 0, p.z, p.z, () => {
      kit.post(0.2, 0.3, 1.7, 0, 0, 0, 0x5c4038, { ...print, rz: -0.14 });
      kit.post(0.15, 0.2, 1.7, 0.23, 1.6, 0, 0x5c4038, { ...print, rz: 0.3 });
      kit.post(0.07, 0.15, 2.3, -0.27, 3.15, 0, 0x5c4038, { ...print, rz: -0.12 });
      for (const [x, y, z, r] of [
        [1.3, 2.55, 0.2, 0.95], [0.6, 2.75, 0, 0.8], [-1.5, 3.1, -0.1, 0.95], [-0.8, 3.3, 0.2, 0.85], [0.95, 3.85, -0.3, 0.9], [0.3, 4.05, 0.1, 0.8],
        [-0.95, 4.5, 0.3, 0.85], [-0.3, 4.75, 0, 0.8], [0.5, 5.25, 0, 0.8], [0, 5.6, 0, 0.75]]) {
        kit.ball(r, x, y, z, 0x35645a, { look: 'print', detail: 2, sy: 0.42, sz: 0.9 });
      }
    });
  },
  cherry(kit, p) {
    const rand = seeded(41);
    const bark = (x, y, z, rTop, rBottom, h, options) => kit.post(rTop, rBottom, h, p.x + x, y, p.z + z, 0x55383c, options);
    bark(0, 0, 0, 0.2, 0.36, 2.4, { sides: 7, look: 'evening' });
    for (let i = 0; i < 4; i++) bark(0, 2.2, 0, 0.07, 0.15, 1.8, { sides: 5, ry: i * 1.6, rx: 0.75, look: 'evening' });
    // In the print: an old bent trunk that forks.
    const limb = (from, to, r0, r1) => {
      const way = new THREE.Vector3(...to).sub(new THREE.Vector3(...from)), length = way.length();
      const turn = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.normalize()));
      const print = { look: 'print', part: 'cherry bark', whole: true };
      bark(...from, r1, r0, length, { ...print, sides: 14, rx: turn.x, ry: turn.y, rz: turn.z });
      kit.ball(r1, p.x + to[0], to[1], p.z + to[2], 0x55383c, { ...print, detail: 2 });
    };
    limb([0, 0, 0], [0.1, 0.35, 0], 0.46, 0.33);
    limb([0.1, 0.35, 0], [-0.06, 1.25, 0.06], 0.33, 0.27);
    limb([-0.06, 1.25, 0.06], [0.2, 2.1, 0], 0.27, 0.22);
    for (const [fork, tip] of [[[1.0, 2.9, 0.35], [1.75, 3.8, 0.5]], [[-0.6, 2.85, 0.45], [-1.5, 3.7, 0.9]], [[0.25, 3.1, -0.6], [0.2, 4.2, -1.3]]]) {
      limb([0.2, 2.1, 0], fork, 0.19, 0.13);
      limb(fork, tip, 0.13, 0.06);
    }
    const together = [p.x, 3.3, p.z]; // one fade over the whole crown
    for (let i = 0; i < 13; i++) {
      const a = i * 2.4, r = 0.4 + (i / 13) * 1.75;
      const size = 0.75 + rand() * 0.4, [x, y, z] = [p.x + Math.cos(a) * r, 4.6 - (i / 13) * 1.0 + rand() * 0.5, p.z + Math.sin(a) * r];
      const color = [0xf2b3c2, 0xe89db4, 0xf7c9d0][i % 3];
      kit.ball(size, x, y, z, color, { sy: 0.75, look: 'evening' });
      // The print draws each ball as a cloud of blossom with a scalloped edge.
      const cloud = { look: 'print', part: `cloud ${i * 7}`, whole: true, fadeFrom: together };
      const pale = i % 3 === 1 ? 0xe89db4 : 0xf2b3c2;
      kit.ball(size * 0.86, x, y, z, pale, { ...cloud, detail: 2, sy: 0.72 });
      for (let k = 0; k < 11; k++) {
        const turn = k * 2.4 + i, up = 1 - (k + 0.5) / 5.5, flat = Math.sqrt(1 - up * up) * size * 0.78;
        kit.ball(size * (0.24 + (k % 3) * 0.05), x + Math.cos(turn) * flat, y + up * size * 0.56, z + Math.sin(turn) * flat, pale, { ...cloud, detail: 1 });
      }
    }
  },
};

export function addProps(kit) {
  for (const p of PROPS) makers[p.kind]?.(kit, p); // gate posts and the hall are in shrine.js
}

// Power lines sagging between the poles, zigzagging across the street.
export function makeWires() {
  const poles = PROPS.filter((p) => p.kind === 'pole');
  const points = [];
  const ends = [{ x: 3.4, z: 34 }, ...poles, { x: -7, z: -44 }];
  for (let i = 0; i < ends.length - 1; i++) {
    for (const [dx, y] of [[-0.7, 7.05], [0, 7.05], [0.7, 7.05], [-0.5, 6.35], [0.5, 6.35]]) {
      const a = ends[i], b = ends[i + 1], n = 10;
      const at = (t) => [a.x + dx + (b.x - a.x) * t, y - 0.75 * 4 * t * (1 - t), a.z + (b.z - a.z) * t];
      for (let k = 0; k < n; k++) points.push(...at(k / n), ...at((k + 1) / n));
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  const plain = tinted(new THREE.LineBasicMaterial(), 0x2c2a40);
  const thin = keepLines(tinted(new THREE.LineBasicMaterial({ transparent: true }), 0x2c2a40)); // one fine line in the print, with no outline of its own
  const wires = new THREE.LineSegments(geometry, plain);
  onLook((look) => { wires.material = look === 'print' ? thin : plain; });
  return wires;
}
