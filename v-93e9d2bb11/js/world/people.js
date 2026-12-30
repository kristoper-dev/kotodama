// Placeholder figures for the three characters. Item G4 replaces how they look.
// Each is its own object, named by its id, so later items can find and move them.
import * as THREE from '../three.js';
import { CHARACTERS } from '../layout.js';
import { Kit } from './kit.js';

const SKIN = 0xe9b48f;

export function makePeople() {
  return CHARACTERS.map((c) => {
    const kit = new Kit();
    addFigure(kit, c);
    const person = kit.build(c.id);
    person.position.set(c.x, c.place === 'shrine' ? 0 : 0.08, c.z);
    person.rotation.y = c.yaw;
    person.add(makeMouth());
    return person;
  });
}

// An open mouth, hidden until they speak. js/talk.js opens and closes it with the voice.
function makeMouth() {
  const mouth = new THREE.Mesh(new THREE.CircleGeometry(0.03, 10), new THREE.MeshBasicMaterial({ color: 0x5b2028 }));
  mouth.name = 'mouth';
  mouth.position.set(0, 1.42, -0.192);
  mouth.rotation.y = Math.PI;
  mouth.visible = false;
  return mouth;
}

// Built facing north (-z), like the player when yaw is 0. `s` is the side: -1 left, 1 right.
function addFigure(kit, look) {
  for (const s of [-1, 1]) { addLeg(kit, s); addArm(kit, s, look.coat); }
  addBody(kit, look);
}

export function addLeg(kit, s) {
  kit.post(0.075, 0.07, 0.7, s * 0.1, 0.04, 0, 0x3a3850, { sides: 7 });
  kit.box(0.13, 0.08, 0.25, s * 0.1, 0, -0.04, 0x2b2733);
}

export function addArm(kit, s, coat) {
  kit.post(0.05, 0.06, 0.52, s * 0.25, 0.75, -0.01, coat, { sides: 7, rz: s * 0.13 });
  kit.ball(0.06, s * 0.255, 0.74, -0.01, SKIN);
}

export function addBody(kit, { coat, hair, apron, longHair }) {
  kit.post(0.17, 0.22, 0.62, 0, 0.68, 0, coat, { sides: 9 });
  if (apron) kit.box(0.27, 0.52, 0.04, 0, 0.62, -0.19, apron, { rx: 0.06 });
  kit.post(0.06, 0.07, 0.1, 0, 1.28, 0, SKIN, { sides: 7 });
  kit.ball(0.185, 0, 1.5, 0, SKIN, { detail: 2, sy: 1.08 });
  kit.ball(0.2, 0, 1.57, 0.055, hair, { detail: 2 });
  kit.box(0.27, 0.07, 0.08, 0, 1.6, -0.145, hair, { rx: 0.25 });
  if (longHair) {
    kit.box(0.3, 0.42, 0.1, 0, 1.14, 0.17, hair);
    for (const s of [-1, 1]) kit.box(0.06, 0.34, 0.13, s * 0.185, 1.24, 0.03, hair);
  }
  for (const s of [-1, 1]) kit.ball(0.02, s * 0.065, 1.49, -0.18, 0x2b2030, { detail: 0, sy: 1.5 });
  kit.box(0.055, 0.014, 0.015, 0, 1.415, -0.178, 0xa8544a);
}
