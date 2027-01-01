// The houses, the café and the convenience store.
// Each is built facing +z with the middle of its front at 0,0, then turned to face the street.
import { STREET, BUILDINGS, GAPS } from '../layout.js';
import { seeded } from './kit.js';

const STYLES = [
  { wall: 0xb9a795, trim: 0x5a4238, roof: 0x3d4866 },
  { wall: 0x8c97ab, trim: 0x3c3a4c, roof: 0x57404f },
  { wall: 0xc2917a, trim: 0x523730, roof: 0x36425c },
  { wall: 0x9ba58f, trim: 0x453f3a, roof: 0x4d4258 },
];
const WARM = [0xffcf7d, 0xffbf6a, 0xffdc9c];
const DARK_GLASS = 0x39405f;

export function addBuildings(kit) {
  const makers = { house: addHouse, cafe: addCafe, store: addStore };
  BUILDINGS.forEach((b, i) => {
    const left = b.side === 'left';
    const width = b.from - b.to, middle = (b.from + b.to) / 2;
    kit.at(left ? -STREET.halfWidth : STREET.halfWidth, 0, middle, left ? Math.PI / 2 : -Math.PI / 2,
      () => makers[b.kind](kit, { ...b, width }, seeded(i + 3)));
  });
  for (const g of GAPS) {
    const x = (g.side === 'left' ? -1 : 1) * (STREET.halfWidth + 0.25);
    const z = (g.from + g.to) / 2;
    kit.box(0.3, 1.7, 1.2, x, 0, z, 0x77707f);
    kit.box(0.44, 0.12, 1.2, x, 1.7, z, 0x4b4860);
    kit.ball(0.6, x + Math.sign(x) * 0.6, 1.7, z, 0x3f6150, { sy: 0.8 });
  }
}

function windowPane(kit, w, h, x, y, lit, trim, rand) {
  const glass = lit ? WARM[Math.floor(rand() * WARM.length)] : DARK_GLASS;
  kit.box(w + 0.16, h + 0.16, 0.08, x, y - 0.08, 0.02, trim);
  kit.box(w, h, 0.04, x, y, 0.06, glass, { batch: 'glow' });
  kit.box(0.06, h, 0.06, x, y, 0.07, trim);
  kit.box(w + 0.3, 0.07, 0.2, x, y - 0.14, 0.08, trim);
}

function addHouse(kit, b, rand) {
  const { width: w, depth: d, height: h } = b;
  const { wall, trim, roof } = STYLES[b.style];
  const upper = 2.75;
  kit.box(w, h, d, 0, 0, -d / 2, wall);
  kit.box(w + 0.04, 0.5, d + 0.04, 0, 0, -d / 2, 0x6f6976); // stone base
  for (const x of [-w / 2 + 0.09, w / 2 - 0.09]) kit.box(0.18, h, 0.1, x, 0, 0.03, trim);
  kit.box(w, 0.14, 0.1, 0, upper + 0.3, 0.03, trim);

  // Roof, with rounded ridge tiles, and a smaller roof over the ground floor.
  if (b.style % 2) kit.gable(w + 0.7, 1.7, d + 1.3, 0, h, -d / 2, roof);
  else kit.at(0, h, -d / 2, Math.PI / 2, () => kit.gable(d + 1.2, 1.9, w + 0.7, 0, 0, 0, roof));
  if (b.style % 2) kit.box(w + 0.8, 0.18, 0.3, 0, h + 1.62, -d / 2, roof + 0x0c0c0c);
  kit.box(w + 0.2, 0.09, 1.0, 0, upper, 0.4, roof, { rx: 0.3 });

  // Ground floor: sliding door on one side, window or shutter on the other.
  const flip = rand() > 0.5 ? 1 : -1;
  const doorX = flip * w * 0.24;
  kit.box(2.0, 2.25, 0.08, doorX, 0, 0.03, trim);
  const doorLit = rand() > 0.35;
  for (const side of [-1, 1]) {
    kit.box(0.82, 1.95, 0.05, doorX + side * 0.45, 0.12, 0.07, doorLit ? 0xf0a95c : DARK_GLASS, { batch: 'glow' });
    for (let i = 0; i < 3; i++) kit.box(0.045, 1.95, 0.05, doorX + side * 0.45 + (i - 1) * 0.24, 0.12, 0.1, trim);
    kit.box(0.82, 0.55, 0.06, doorX + side * 0.45, 0.12, 0.1, trim);
  }
  kit.box(2.1, 0.1, 0.5, doorX, 0, 0.25, 0x8c8593); // step
  if (b.style === 1 || b.style === 2) {
    // A split curtain (noren) over the door.
    for (let i = 0; i < 4; i++) kit.box(0.44, 0.55, 0.03, doorX + (i - 1.5) * 0.47, 1.65, 0.2, b.style === 1 ? 0x35507e : 0x9c3f38);
    kit.box(2.0, 0.05, 0.05, doorX, 2.2, 0.2, 0xc9a474);
  }
  windowPane(kit, w * 0.3, 1.15, -flip * w * 0.24, 1.0, rand() > 0.4, trim, rand);

  // Upstairs windows, a balcony on some houses.
  const count = w > 8.5 ? 3 : 2;
  for (let i = 0; i < count; i++) {
    const x = (i - (count - 1) / 2) * (w / count) * 0.92;
    windowPane(kit, 1.35, 1.15, x, upper + 1.0, rand() > 0.45, trim, rand);
  }
  if (b.style === 0 || b.style === 3) {
    const bw = w * 0.42, bx = -flip * w * 0.22;
    kit.box(bw, 0.1, 0.75, bx, upper + 0.35, 0.4, trim);
    kit.box(bw, 0.06, 0.06, bx, upper + 1.05, 0.74, trim);
    for (let i = 0; i <= 8; i++) kit.box(0.04, 0.7, 0.04, bx + (i / 8 - 0.5) * (bw - 0.06), upper + 0.4, 0.74, trim);
  }

  // Everyday clutter: air conditioner, letter box, pot plants. All flat against the wall.
  kit.box(0.7, 0.5, 0.28, flip * w * 0.42, upper + 0.5, 0.16, 0xcfcad2);
  kit.box(0.24, 0.32, 0.14, doorX - flip * 1.25, 1.15, 0.1, 0xb2453a);
  for (let i = 0; i < 3; i++) {
    const x = -flip * (w * 0.1 + i * 0.5);
    kit.post(0.15, 0.11, 0.26, x, 0.08, 0.2, 0xa65f42, { sides: 6 });
    kit.ball(0.2 + rand() * 0.06, x, 0.5, 0.2, [0x4c7a55, 0x5f8a50, 0x3f6d5c][i], { sy: 1.2, detail: 0 });
  }
}

// A hollow shop with an open front, so the inside can be seen through the glass.
function shell(kit, w, h, d, depthInside, wall, inside, floor) {
  const t = 0.2, P = { part: `shop wall ${w}` };
  kit.box(w, h, d - depthInside, 0, 0, -depthInside - (d - depthInside) / 2, wall, P);
  for (const s of [-1, 1]) {
    kit.box(t, h, depthInside, s * (w / 2 - t / 2), 0, -depthInside / 2, wall, P);
    kit.box(0.02, 2.8, depthInside, s * (w / 2 - t - 0.01), 0.05, -depthInside / 2, inside.side, { batch: 'glow' });
  }
  kit.box(w, h - 2.8, depthInside, 0, 2.8, -depthInside / 2, wall, P);
  kit.box(w - 0.4, 0.02, depthInside, 0, 2.77, -depthInside / 2, inside.ceiling, { batch: 'glow' });
  kit.box(w - 0.4, 0.05, depthInside, 0, 0.05, -depthInside / 2, floor, { batch: 'glow' });
  kit.box(w - 0.4, 2.75, 0.02, 0, 0.05, -depthInside + 0.01, inside.back, { batch: 'glow' });
}

// The café's sliding door, separate because it moves. Built like the front, around its own middle.
export function addCafeDoor(kit) {
  const wood = 0x5c382b;
  kit.box(1.8, 0.6, 0.06, 0, 0.1, 0, wood);
  for (const s of [-1, 0, 1]) kit.box(0.1, 2.5, 0.08, s * 0.85, 0.1, 0, wood);
  for (const y of [1.5, 2.5]) kit.box(1.8, 0.1, 0.07, 0, y, 0, wood);
  kit.box(0.05, 0.4, 0.12, 0.7, 1.0, 0, 0xd9b35f);
  kit.box(1.7, 1.9, 0.01, 0, 0.7, 0, 0xfff0d0, { batch: 'glass' });
}

function addCafe(kit, b, rand) {
  const { width: w, depth: d, height: h } = b;
  const wood = 0x5c382b, dark = 0x3a2521, G = { batch: 'glow' };
  shell(kit, w, h, d, 3.4, 0xa9674c, { side: 0xc77f49, ceiling: 0x8a5232, back: 0xe09a57 }, 0x7d4a30);
  kit.at(0, h, -d / 2, Math.PI / 2, () => kit.gable(d + 1, 2.1, w + 0.7, 0, 0, 0, 0x3a4560));

  // Front: low wooden panels, tall windows, a door in the middle.
  for (const s of [-1, 1]) {
    kit.box(3.7, 0.75, 0.16, s * 2.9, 0, -0.08, wood);
    kit.box(3.7, 0.1, 0.34, s * 2.9, 0.75, 0, dark);
    for (let i = 0; i < 4; i++) kit.box(0.09, 2.05, 0.12, s * (1.09 + i * 1.21), 0.75, -0.08, dark);
    kit.box(3.7, 0.07, 0.1, s * 2.9, 2.1, -0.08, dark);
    kit.box(3.7, 1.95, 0.01, s * 2.9, 0.85, -0.1, 0xfff0d0, { batch: 'glass' });
  }
  kit.box(1.9, 0.16, 0.18, 0, 2.62, -0.06, dark);
  for (const s of [-1, 1]) kit.box(0.14, 2.7, 0.18, s * 0.97, 0, -0.06, dark);
  kit.box(2.2, 0.09, 0.55, 0, 0, 0.28, 0x8c8593);

  // Inside: counter, shelves of cups, hanging lamps, tables.
  kit.box(6.4, 1.0, 0.6, -0.8, 0.1, -2.5, 0x6a3c28, G);
  kit.box(6.6, 0.08, 0.75, -0.8, 1.1, -2.5, 0x9a6238, G);
  for (const y of [1.55, 2.05]) {
    kit.box(6.2, 0.05, 0.25, -0.8, y, -3.25, 0x6a3c28, G);
    for (let i = 0; i < 18; i++) {
      const c = [0xf6ead2, 0xc7573f, 0x5f8a86, 0xe8c06a][Math.floor(rand() * 4)];
      kit.box(0.14, 0.16 + rand() * 0.14, 0.14, -3.7 + i * 0.34, y + 0.05, -3.25, c, G);
    }
  }
  for (const x of [-3.4, -1.5, 1.5, 3.4]) {
    kit.box(0.02, 0.6, 0.02, x, 2.2, -1.2, 0x4a2a20, G);
    kit.post(0.07, 0.25, 0.24, x, 2.0, -1.2, 0xc4513a, G);
    kit.ball(0.1, x, 2.0, -1.2, 0xfff3cf, G);
    kit.post(0.42, 0.42, 0.05, x, 0.78, -1.2, 0x8a5534, G);
    kit.post(0.05, 0.05, 0.7, x, 0.1, -1.2, 0x4a2a20, G);
    kit.post(0.05, 0.04, 0.09, x + 0.12, 0.83, -1.1, 0xfaf0dc, G);
    for (const s of [-1, 1]) {
      kit.box(0.36, 0.06, 0.36, x + s * 0.65, 0.48, -1.2, 0x9c4a35, G);
      kit.box(0.06, 0.45, 0.36, x + s * 0.82, 0.52, -1.2, 0x9c4a35, G);
    }
  }

  // Striped awning, upstairs windows with flower boxes, and wall lamps.
  const stripes = 20;
  for (let i = 0; i < stripes; i++) {
    const x = (i - (stripes - 1) / 2) * ((w - 0.6) / stripes);
    const c = i % 2 ? 0xf0dfc0 : 0xb5473a;
    kit.box((w - 0.6) / stripes, 0.06, 1.25, x, 2.62, 0.55, c, { rx: 0.27 });
    kit.box((w - 0.6) / stripes, 0.2, 0.04, x, 2.3, 1.14, c);
  }
  kit.box(5.4, 0.86, 0.12, 0, 2.69, 0.12, dark);
  for (const x of [-3.1, 0, 3.1]) {
    windowPane(kit, 1.5, 1.2, x, 4.0, x !== 0, dark, rand);
    kit.box(1.7, 0.24, 0.3, x, 3.68, 0.2, wood);
    for (let i = 0; i < 5; i++) kit.ball(0.16, x - 0.64 + i * 0.32, 3.98, 0.22, i % 2 ? 0xe5828c : 0x558058, { detail: 0 });
  }
  // The hanging sign's bracket (its writing is added in signs.js).
  kit.box(0.7, 1.58, 0.2, w / 2 - 0.5, 3.26, 0.45, 0x7a3b26, { ry: Math.PI / 2 });
  kit.box(0.06, 0.06, 0.9, w / 2 - 0.5, 4.86, 0.45, dark);
}

function addStore(kit, b, rand) {
  const { width: w, depth: d, height: h } = b;
  const frame = 0x4d5a66, G = { batch: 'glow' };
  shell(kit, w, h, d, 5, 0xcfd6dc, { side: 0xdfeef0, ceiling: 0xf4fbff, back: 0xe8f4f4 }, 0xc6d3d6);
  kit.box(w + 0.2, 0.25, d + 0.2, 0, h, -d / 2, 0x66707c);
  kit.box(w, 1.0, 0.36, 0, 2.86, 0.17, 0x55616c); // behind the big sign

  // Glass front with a sliding door in the middle.
  for (let i = 0; i <= 8; i++) kit.box(0.08, 2.8, 0.12, (i / 8 - 0.5) * (w - 0.2), 0, -0.08, frame);
  kit.box(w, 0.3, 0.14, 0, 0, -0.08, frame);
  kit.box(w, 0.07, 0.1, 0, 2.3, -0.08, frame);
  kit.box(w - 0.3, 2.5, 0.01, 0, 0.3, -0.1, 0xeaffff, { batch: 'glass' });
  kit.box(w - 0.3, 0.12, 0.02, 0, 0.95, 0, 0x23877f, G);
  kit.box(w - 0.3, 0.05, 0.02, 0, 1.09, 0, 0xf3b93f, G);
  kit.box(2.4, 0.03, 0.9, 0, 0.08, 0.45, 0x3c5a5c); // door mat

  // Inside: ceiling lights, aisles full of colour, a drinks wall, the till.
  for (let i = 0; i < 4; i++) kit.box(w - 1.4, 0.03, 0.16, 0, 2.72, -0.8 - i * 1.15, 0xffffff, G);
  const snacks = [0xe8584a, 0xf2b63c, 0x3f9a8f, 0x4a74c9, 0xf08a5a, 0xf6f0de, 0x8fbf5a, 0xd66a9a];
  for (const [ax, width] of [[-4.2, 3.2], [0.1, 3.4]]) {
    for (const az of [-1.5, -3.2]) {
      kit.box(width, 1.5, 0.12, ax, 0.1, az - 0.25, 0x9fb0b6, G);
      for (let row = 0; row < 3; row++) {
        kit.box(width, 0.04, 0.4, ax, 0.32 + row * 0.42, az, 0xb9c8cc, G);
        const n = Math.round(width / 0.2);
        for (let i = 0; i < n; i++) {
          const c = snacks[Math.floor(rand() * snacks.length)];
          kit.box(0.17, 0.2 + rand() * 0.12, 0.2, ax - width / 2 + 0.1 + i * 0.2, 0.36 + row * 0.42, az + 0.05, c, G);
        }
      }
    }
  }
  kit.box(w - 1.6, 2.2, 0.1, -0.3, 0.1, -4.85, 0x7fa3b4, G);
  for (let row = 0; row < 4; row++) {
    for (let i = 0; i < 48; i++) {
      const c = snacks[Math.floor(rand() * snacks.length)];
      kit.box(0.13, 0.32, 0.1, -5.7 + i * 0.23, 0.28 + row * 0.5, -4.72, c, G);
    }
  }
  kit.box(2.6, 1.0, 0.7, 4.4, 0.1, -2.4, 0xf4f1e6, G);
  kit.box(2.6, 0.2, 0.02, 4.4, 0.75, -2.04, 0x23877f, G);
  kit.box(0.5, 0.35, 0.3, 4.1, 1.1, -2.4, 0x36454f, G);
  kit.box(0.6, 0.6, 0.45, 5.2, 1.1, -2.4, 0xffc46a, G); // hot food case
}
