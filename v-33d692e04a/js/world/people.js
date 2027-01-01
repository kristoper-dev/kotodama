// The three characters, and the body parts the player's own figure shares with them.
// Each is its own object, named by its id, so the talks can find and turn them.
import * as THREE from '../three.js';
import { CHARACTERS } from '../layout.js';
import { Kit } from './kit.js';
import { tinted } from './paint.js';

const HEAD = { r: 0.185, y: 1.5, tall: 1.08 };
const SKIN = 0xe9b48f, WHITE = 0xf4f0e8, HAIR = 0x2b2030;

// All are built facing north (-z), like the player when yaw is 0. `s` is the side: -1 left, 1 right.
const LOOKS = {
  // Long hair in a red headscarf, a cream apron, and a round tray in both hands.
  'cafe-person'(kit) {
    const coat = 0x8c4a3c, scarf = 0xc7473a;
    for (const s of [-1, 1]) addArmForward(kit, s, coat); // her legs are separate, see WALKERS
    addBody(kit, { coat, hair: HAIR, apron: 0xe9dcc0, longHair: true });
    kit.post(0.23, 0.29, 0.36, 0, 0.5, 0, 0x5a2f2a, { sides: 9 }); // skirt
    kit.post(0.15, 0.216, 0.13, 0, 1.665, 0.03, scarf, { sides: 10, look: 'evening' });
    kit.ball(0.212, 0, 1.6, 0.062, scarf, { look: 'print', detail: 7, sy: 0.92, part: 'scarf', whole: true }); // tied close around the head
    for (const s of [-1, 1]) kit.box(0.11, 0.07, 0.05, s * 0.06, 1.6, 0.25, scarf, { rz: s * 0.5 });
    kit.post(0.24, 0.22, 0.025, 0, 1.03, -0.42, 0xb9bfca, { sides: 14, look: 'evening' });
    kit.post(0.24, 0.22, 0.025, 0, 1.03, -0.42, 0xb9bfca, { sides: 32, look: 'print' });
  },
  // Short hair under a cap, a striped uniform with a name badge, one hand held out.
  'store-person'(kit) {
    const coat = 0x2f8f88, stripe = 0xf3c65a, cap = 0x23706b;
    for (const s of [-1, 1]) addLeg(kit, s);
    addArm(kit, -1, coat);
    addArmForward(kit, 1, coat);
    addBody(kit, { coat, hair: 0x4a3024 });
    kit.post(0.199, 0.206, 0.07, 0, 0.98, 0, stripe, { sides: 9 });
    kit.post(0.211, 0.218, 0.05, 0, 0.78, 0, WHITE, { sides: 9 });
    kit.box(0.09, 0.05, 0.02, -0.08, 1.13, -0.175, WHITE, { rx: 0.08 });
    kit.post(0.14, 0.212, 0.14, 0, 1.62, 0.02, cap, { sides: 10 });
    kit.box(0.25, 0.025, 0.17, 0, 1.63, -0.24, stripe, { rx: 0.12, look: 'evening' });
    kit.ball(0.15, 0, 1.632, -0.175, cap, { look: 'print', detail: 5, sy: 0.09, sz: 0.95, rx: 0.12, whole: true }); // the peak of the cap
  },
  // A shrine helper: white robe with wide sleeves, long red skirt, tied-back hair, and a broom.
  'shrine-person'(kit) {
    const red = 0xc23b2c;
    for (const s of [-1, 1]) kit.box(0.12, 0.06, 0.24, s * 0.09, 0, -0.05, WHITE);
    addArm(kit, -1, WHITE);
    addArmForward(kit, 1, WHITE);
    kit.box(0.09, 0.34, 0.2, -0.28, 0.8, 0, WHITE, { rz: -0.13, look: 'evening' }); // sleeves
    kit.box(0.09, 0.26, 0.24, 0.25, 0.79, -0.13, WHITE, { look: 'evening' });
    const sleeve = { part: 'sleeve' };
    kit.soft(0.12, 0.36, 0.21, -0.27, 0.79, -0.01, WHITE, { rz: -0.1, ...sleeve });
    kit.soft(0.12, 0.3, 0.24, 0.25, 0.78, -0.15, WHITE, sleeve);
    addBody(kit, { coat: WHITE, hair: HAIR });
    kit.post(0.215, 0.31, 0.84, 0, 0.05, 0, red, { sides: 10 });
    kit.box(0.15, 0.06, 0.03, 0, 0.83, -0.22, red); // the bow at the waist
    for (const s of [-1, 1]) kit.box(0.035, 0.3, 0.02, s * 0.05, 1.03, -0.178, red, { rz: s * 0.3, rx: 0.05, look: 'evening' }); // collar
    // In the print the collar meets in a point, as a robe does.
    for (const s of [-1, 1]) kit.box(0.032, 0.27, 0.014, s * 0.008, 1.045, -0.199, red, { rz: -s * 0.3, rx: 0.09, look: 'print', part: 'collar', whole: true });
    kit.box(0.17, 0.62, 0.08, 0, 0.86, 0.215, HAIR);
    kit.box(0.2, 0.07, 0.1, 0, 1.3, 0.215, WHITE); // paper hair tie
    kit.post(0.017, 0.017, 1.25, 0.25, 0.32, -0.36, 0xc9a474, { sides: 6 });
    kit.post(0.045, 0.15, 0.34, 0.25, 0.01, -0.36, 0x8a6a42, { sides: 7 });
    kit.ball(0.06, 0.25, 1.05, -0.35, SKIN);
  },
};

// The people who walk somewhere, so their legs have to swing.
const WALKERS = ['cafe-person'];
const HIP = 0.72;

// A limb built around the joint it swings from.
export function addLimb(group, name, x, y, build) {
  const kit = new Kit({ close: true });
  kit.at(-x, -y, 0, 0, () => build(kit));
  const part = kit.build(name);
  part.position.set(x, y, 0);
  group.add(part);
  return part;
}

export function makePeople() {
  return CHARACTERS.map((c) => {
    const kit = new Kit({ close: true });
    LOOKS[c.id](kit);
    const person = kit.build(c.id);
    person.position.set(c.x, c.place === 'shrine' ? 0 : 0.08, c.z);
    person.rotation.y = c.yaw;
    person.add(makeMouth());
    if (WALKERS.includes(c.id)) person.userData.legs = [-1, 1].map((s) => addLimb(person, `${c.id}-leg`, s * 0.1, HIP, (limb) => addLeg(limb, s)));
    return person;
  });
}

// An open mouth, hidden until they speak. js/talk.js opens and closes it with the voice.
export function makeMouth() {
  const mouth = new THREE.Mesh(new THREE.CircleGeometry(0.03, 10), tinted(new THREE.MeshBasicMaterial(), 0x5b2028));
  mouth.name = 'mouth';
  mouth.position.set(0, 1.42, -0.192);
  mouth.rotation.y = Math.PI;
  mouth.visible = false;
  return mouth;
}

export function addLeg(kit, s) {
  kit.post(0.075, 0.07, 0.7, s * 0.1, 0.04, 0, 0x3a3850, { sides: 7, look: 'evening' });
  kit.box(0.13, 0.08, 0.25, s * 0.1, 0, -0.04, 0x2b2733, { look: 'evening' });
  kit.post(0.096, 0.08, 0.68, s * 0.098, 0.06, 0, 0x3a3850, { sides: 20, look: 'print' }); // fuller, like trousers
  kit.soft(0.14, 0.09, 0.27, s * 0.1, 0, -0.045, 0x2b2733);
}

export function addArm(kit, s, coat) {
  kit.post(0.05, 0.06, 0.52, s * 0.25, 0.75, -0.01, coat, { sides: 7, rz: s * 0.13, part: 'sleeve', whole: true });
  addShoulder(kit, s * 0.183, 1.262, coat);
  kit.ball(0.06, s * 0.255, 0.74, -0.01, SKIN);
}

// Bent at the elbow, with the hand at (s * 0.25, 1.03, -0.36).
function addArmForward(kit, s, coat) {
  kit.post(0.05, 0.06, 0.28, s * 0.24, 0.98, 0, coat, { sides: 7, rz: s * 0.18, part: 'sleeve', whole: true });
  addShoulder(kit, s * 0.19, 1.254, coat);
  kit.ball(0.06, s * 0.243, 0.99, 0.005, coat, { look: 'print', detail: 3, part: 'sleeve', whole: true }); // elbow
  kit.post(0.05, 0.055, 0.32, s * 0.25, 1.0, 0.02, coat, { sides: 7, rx: -1.5, part: 'sleeve', whole: true });
  kit.ball(0.06, s * 0.25, 1.02, -0.35, SKIN);
}

// Only the print joins the arm to the body with a round shoulder.
function addShoulder(kit, x, y, coat) {
  kit.ball(0.053, x, y, -0.005, coat, { look: 'print', detail: 3, part: 'sleeve', whole: true });
}

export function addBody(kit, { coat, hair, apron, longHair }) {
  kit.post(0.17, 0.22, 0.62, 0, 0.68, 0, coat, { sides: 9, part: 'coat', whole: true });
  kit.ball(0.17, 0, 1.295, 0, coat, { look: 'print', detail: 3, sy: 0.3, part: 'coat', whole: true }); // rounded shoulders
  if (apron) {
    kit.box(0.27, 0.52, 0.04, 0, 0.62, -0.19, apron, { rx: 0.06, look: 'evening' });
    // In the print it lies around the body, and out over the skirt.
    for (const [top, bottom, h, y] of [[0.188, 0.213, 0.34, 0.85], [0.238, 0.292, 0.3, 0.55]]) {
      kit.add(new THREE.CylinderGeometry(top, bottom, h, 12, 1, true, Math.PI - 0.72, 1.44).translate(0, h / 2, 0), apron, 0, y, 0, { look: 'print', part: 'apron', whole: true });
    }
  }
  kit.post(0.06, 0.07, 0.1, 0, 1.28, 0, SKIN, { sides: 7 });
  kit.ball(HEAD.r, 0, HEAD.y, 0, SKIN, { detail: 2, sy: HEAD.tall, part: 'face', whole: true });
  kit.ball(0.2, 0, 1.57, 0.055, hair, { detail: 2, part: 'hair', whole: true });
  kit.ball(0.192, 0, 1.49, 0.03, hair, { look: 'print', detail: 7, part: 'hair', whole: true }); // covers the back of the head
  kit.box(0.27, 0.07, 0.08, 0, 1.6, -0.145, hair, { rx: 0.25, look: 'evening' });
  if (longHair) {
    kit.box(0.3, 0.42, 0.1, 0, 1.14, 0.17, hair, { look: 'evening' });
    for (const s of [-1, 1]) kit.box(0.06, 0.34, 0.13, s * 0.185, 1.24, 0.03, hair, { look: 'evening' });
    const long = { look: 'print', detail: 7, part: 'hair', whole: true };
    kit.ball(0.2, 0, 1.33, 0.11, hair, { ...long, sx: 0.92, sy: 1.35, sz: 0.55 });
    for (const s of [-1, 1]) kit.ball(0.16, s * 0.172, 1.42, 0.0, hair, { ...long, sx: 0.24, sz: 0.5 });
  }
  for (const s of [-1, 1]) kit.ball(0.02, s * 0.065, 1.49, -0.18, 0x2b2030, { detail: 0, sy: 1.5, look: 'evening' });
  kit.box(0.055, 0.014, 0.015, 0, 1.415, -0.178, 0xa8544a, { look: 'evening' });
  addCalmFace(kit);
}

// The print's face: a few brush strokes. Eyes lowered in a soft smile, light brows, a hint of a nose and a small mouth.
function addCalmFace(kit) {
  const ink = 0x2b2030, soft = 0xa65f42;
  for (const s of [-1, 1]) {
    const side = (points) => points.map(([x, y]) => [s * x, y]);
    brush(kit, side([[0.036, -0.02], [0.067, -0.003], [0.1, -0.019]]), [0.005, 0.0095, 0.006], ink); // the lid
    brush(kit, side([[0.057, -0.0135], [0.068, -0.0115], [0.079, -0.0135]]), [0.007, 0.011, 0.007], ink); // the eye under it
    brush(kit, side([[0.04, 0.036], [0.07, 0.05], [0.102, 0.034]]), [0.005, 0.0065, 0.003], 0x4a3024); // brow
  }
  brush(kit, [[0.005, -0.03], [0.014, -0.05], [0.001, -0.053]], [0.003, 0.0042, 0.003], soft);
  brush(kit, [[-0.027, -0.083], [0, -0.0935], [0.027, -0.083]], [0.004, 0.0105, 0.004], 0xa8544a);
}

// One curved stroke on the front of the head, from the first point past the second to the third.
// Points are [right, up] from the middle of the face, in metres, and `widths` is how wide the brush is at each.
function brush(kit, points, widths, hex) {
  const bend = (list, t) => (1 - t) ** 2 * list[0] + 2 * t * (1 - t) * (2 * list[1] - (list[0] + list[2]) / 2) + t * t * list[2];
  const at = (t) => [0, 1].map((k) => bend(points.map((p) => p[k]), t));
  const pieces = 9;
  for (let i = 0; i < pieces; i++) {
    const [a, b] = [at(i / pieces), at((i + 1) / pieces)], x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2;
    const width = bend(widths, (i + 0.5) / pieces), length = Math.hypot(b[0] - a[0], b[1] - a[1]) + width * 0.45;
    const out = Math.sqrt(HEAD.r ** 2 - x ** 2 - (y / HEAD.tall) ** 2);
    kit.at(x, HEAD.y + y, -out, -Math.asin(x / HEAD.r), () => {
      kit.add(new THREE.BoxGeometry(length, width, 0.005), hex, 0, 0, 0, { rz: Math.atan2(b[1] - a[1], b[0] - a[0]), look: 'print', part: 'face', whole: true });
    });
  }
}
