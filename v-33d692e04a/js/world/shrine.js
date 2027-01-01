// The shrine at the north end of the street: gate, path, hall, trees.
import { SHRINE, PROPS } from '../layout.js';

const RED = 0xc8432f, DARK = 0x33293a, STONE = 0x8f8b9c, WOOD = 0x7a4a35, ROOF = 0x3f5a62;

export function addShrine(kit) {
  addGate(kit);
  addWalls(kit);
  // Stone path from the gate to the hall, over gravel.
  for (let i = 0; i < 9; i++) kit.box(2.3, 0.05, 0.92, 0, 0.01, -22.7 - i * 1.0, i % 2 ? 0x9a95a6 : 0xa7a1b0);
  const hall = PROPS.find((p) => p.kind === 'shrineHall');
  kit.at(hall.x, 0, hall.z, 0, () => addHall(kit, hall.w, hall.d));
}

function addGate(kit) {
  const z = -23.6;
  for (const s of [-1, 1]) {
    kit.post(0.23, 0.29, 5.0, s * 2.7, 0, z, RED, { rz: s * 0.03, sides: 10 });
    kit.post(0.33, 0.36, 0.5, s * 2.7, 0, z, DARK, { sides: 10 });
  }
  kit.box(6.6, 0.3, 0.3, 0, 3.75, z, RED);
  kit.box(7.4, 0.32, 0.46, 0, 4.98, z, RED);
  kit.box(7.9, 0.24, 0.62, 0, 5.3, z, DARK);
  for (const s of [-1, 1]) kit.box(1.3, 0.24, 0.62, s * 4.3, 5.36, z, DARK, { rz: s * 0.16 });
  kit.box(0.86, 1.44, 0.2, 0, 3.6, z + 0.14, DARK); // behind the name board
  // Twisted rope with paper streamers.
  for (let i = 0; i < 12; i++) {
    const t = i / 11 - 0.5;
    kit.box(0.5, 0.15, 0.15, t * 4.7, 3.22 + t * t * 1.4, z + 0.2, 0xd9c48f, { rz: t * 0.55, look: 'evening' });
  }
  // In the print: one round rope, thickest in the middle, with a line where each turn of straw shows.
  const sag = (t) => [t * 4.7, 3.24 + t * t * 1.4], turns = 46;
  for (let i = 0; i < turns; i++) {
    const t = (i + 0.5) / turns - 0.5, [x, y] = sag(t), thick = 0.11 - Math.abs(t) * 0.1;
    kit.ball(thick, x, y, z + 0.2, 0xd9c48f, { look: 'print', detail: 2, sx: 0.8, sy: 1.05, rz: -0.55 });
  }
  for (const x of [-1.7, -0.8, 0.8, 1.7]) {
    for (let i = 0; i < 3; i++) kit.box(0.17, 0.2, 0.02, x + (i % 2 ? 0.06 : -0.03), 3.02 - i * 0.17, z + 0.22, 0xf5f1ea);
  }
}

function addWalls(kit) {
  const { halfWidth: w, south, north } = SHRINE;
  const length = south - north, middle = (south + north) / 2;
  const wall = (lengthX, lengthZ, x, z) => {
    kit.box(lengthX, 1.5, lengthZ, x, 0, z, 0x7d7887);
    kit.box(lengthX + 0.24, 0.16, lengthZ + 0.24, x, 1.5, z, 0x474660);
  };
  wall(0.5, length, -w - 0.25, middle);
  wall(0.5, length, w + 0.25, middle);
  wall(w * 2 + 1, 0.5, 0, north - 0.25);
}

function addHall(kit, w, d) {
  const G = { batch: 'glow' };
  kit.box(w, 0.55, d, 0, 0, 0, STONE);
  for (let i = 0; i < 3; i++) kit.box(2.8, 0.18 * (3 - i), 0.32, 0, 0, d / 2 - 0.02 + 0.12 * i, 0x9d98a9);
  const back = -0.7;
  kit.box(w - 1.4, 2.7, d - 2.3, 0, 0.55, back, 0xd8cbb8);
  for (const x of [-2.9, -1.1, 1.1, 2.9]) {
    kit.post(0.14, 0.14, 2.75, x, 0.55, d / 2 - 0.55, RED, { sides: 8 });
    kit.box(0.2, 2.7, 0.12, x, 0.55, back + (d - 2.3) / 2 + 0.02, RED);
  }
  // Lit paper doors.
  const front = back + (d - 2.3) / 2;
  for (const x of [-2.0, -0.5, 0.5, 2.0]) {
    const pw = Math.abs(x) > 1 ? 1.5 : 0.95;
    kit.box(pw, 2.0, 0.05, x, 0.8, front + 0.03, 0xffc877, G);
    for (let i = 0; i <= 3; i++) kit.box(0.04, 2.0, 0.05, x + (i / 3 - 0.5) * pw, 0.8, front + 0.06, WOOD);
    for (let i = 0; i <= 4; i++) kit.box(pw, 0.04, 0.05, x, 0.8 + i * 0.5, front + 0.06, WOOD);
  }
  // Railing, beam, and the two-part roof.
  for (const s of [-1, 1]) {
    kit.box(2.1, 0.08, 0.08, s * 2.55, 1.2, d / 2 - 0.12, RED);
    for (let i = 0; i < 4; i++) kit.box(0.07, 0.65, 0.07, s * (1.55 + i * 0.66), 0.55, d / 2 - 0.12, RED);
  }
  kit.box(w - 0.6, 0.26, 0.26, 0, 3.2, d / 2 - 0.55, RED);
  kit.box(w - 0.9, 0.3, d - 1.4, 0, 3.24, -0.2, WOOD);
  kit.hip(w + 2.4, d + 2.0, 0.22, 0.97, 0, 3.5, 0, ROOF);
  kit.hip(w + 2.0, d + 1.6, 1.3, 0.62, 0, 3.7, 0, ROOF);
  kit.gable(w * 0.8, 1.5, d * 0.85, 0, 4.98, 0, ROOF);
  kit.box(w * 0.84, 0.24, 0.4, 0, 6.38, 0, DARK);
  for (const s of [-1, 1]) {
    for (const lean of [-1, 1]) kit.box(0.14, 1.5, 0.14, s * w * 0.38, 6.2, lean * 0.1, 0xd0a24a, { rx: lean * 0.6 });
  }
  // The bell and its rope.
  kit.ball(0.23, 0, 3.1, d / 2 + 0.25, 0xd9a93f);
  kit.box(0.4, 0.1, 0.9, 0, 3.32, d / 2 + 0.05, WOOD);
  for (let i = 0; i < 5; i++) kit.box(0.12, 0.34, 0.12, 0, 2.6 - i * 0.34, d / 2 + 0.25, i % 2 ? 0xf2ead8 : 0xc8432f, { ry: i * 0.4 });
}
