// What changes in the town when a talk works: dishes on the table, an umbrella to carry, lights that show the way.
// Quests name these in `held`. Each is built the first time it is needed, and lasts until the page is reloaded.
import * as THREE from '../three.js';
import { CHARACTERS, STREET } from '../layout.js';
import { Kit, dressKit } from './kit.js';
import { tinted } from './paint.js';
import { addCafeDoor } from './buildings.js';

const LEFT = 0, RIGHT = 1; // the player's hands

function cup(kit, outside, inside) {
  kit.post(0.055, 0.042, 0.11, 0, 0, 0, outside, { sides: 12 });
  kit.post(0.046, 0.046, 0.004, 0, 0.109, 0, inside, { sides: 12, batch: 'glow' });
}

function umbrella(kit, color, dark) {
  kit.post(0.012, 0.012, 1.0, 0, -0.12, 0, 0x4a3a34, { sides: 6 });
  kit.box(0.07, 0.03, 0.03, 0.03, -0.13, 0, 0x4a3a34);
  kit.post(0.02, 0.56, 0.27, 0, 0.72, 0, color, { sides: 8 });
  kit.post(0.5, 0.52, 0.012, 0, 0.712, 0, dark, { sides: 8 });
  kit.post(0.004, 0.014, 0.08, 0, 0.98, 0, 0x4a3a34, { sides: 6 });
}

// `hand` is the player's hand that takes it.
const THINGS = {
  onigiri: { hand: LEFT, build(kit) {
    kit.post(0.035, 0.1, 0.15, 0, 0, 0, 0xfaf7ef, { sides: 3 });
    kit.box(0.08, 0.07, 0.115, 0, -0.005, 0.0, 0x24352b);
  } },
  bag: { hand: LEFT, build(kit) {
    kit.box(0.2, 0.2, 0.12, 0, -0.24, 0, 0xf4f1ea);
    kit.box(0.202, 0.05, 0.122, 0, -0.18, 0, 0x2f8f88);
    for (const s of [-1, 1]) kit.box(0.02, 0.08, 0.02, s * 0.06, -0.05, 0, 0xf4f1ea);
  } },
  'umbrella-red': { hand: RIGHT, build: (kit) => umbrella(kit, 0xd8483c, 0x8f2c28) },
  'umbrella-blue': { hand: RIGHT, build: (kit) => umbrella(kit, 0x3f78c9, 0x274c86) },
  'umbrella-yellow': { hand: RIGHT, build: (kit) => umbrella(kit, 0xf3c234, 0xa87f1c) },
};

// Dishes on the café table. `eaten` is what is left after the meal.
const plate = (kit, r = 0.13) => kit.post(r, r * 0.7, 0.018, 0, 0, 0, 0xfaf6ee, { sides: 16 });
const DISHES = {
  water: { build: (kit, eaten) => { kit.post(0.035, 0.03, 0.1, 0, 0, 0, 0xcfe6f2, { sides: 10 }); if (!eaten) kit.post(0.031, 0.031, 0.004, 0, 0.098, 0, 0x8fd0ee, { sides: 10, batch: 'glow' }); } },
  menu: { build(kit) {
    for (const s of [-1, 1]) kit.box(0.13, 0.012, 0.2, s * 0.066, 0.01, 0, 0x7a2f2a, { rz: s * 0.12 });
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) kit.box(0.09, 0.004, 0.012, s * 0.066, 0.026, -0.06 + i * 0.04, 0xf4e6c8, { rz: s * 0.12 });
  } },
  curry: { build(kit, eaten) {
    plate(kit, 0.16);
    if (eaten) { kit.ball(0.03, 0.05, 0.02, 0.02, 0x8a5a24, { sy: 0.2 }); return; }
    kit.ball(0.075, -0.05, 0.025, 0, 0xfdfaf0, { sy: 0.6 });
    kit.ball(0.085, 0.045, 0.02, 0, 0x9a5f22, { sy: 0.35 });
    for (const [x, z, c] of [[0.06, 0.03, 0xe07b2f], [0.03, -0.035, 0xe8c46a], [0.085, -0.01, 0xe07b2f]]) kit.box(0.025, 0.02, 0.025, x, 0.045, z, c, { ry: x * 20 });
  } },
  sandwich: { build(kit, eaten) {
    plate(kit);
    if (eaten) { kit.ball(0.01, 0.03, 0.02, 0.02, 0xd9b070); return; }
    for (const s of [-1, 1]) for (const [i, c] of [0xf3dfb0, 0x7fb35a, 0xe86a5a, 0xf3dfb0].entries()) kit.post(0.062, 0.062, 0.018, s * 0.05, 0.02 + i * 0.019, 0, c, { sides: 3, ry: s * 0.5 });
  } },
  cake: { build(kit, eaten) {
    plate(kit);
    if (eaten) { kit.ball(0.01, 0.02, 0.02, 0.03, 0xfff3e0); return; }
    kit.post(0.08, 0.08, 0.04, 0, 0.018, 0, 0xf6dc9a, { sides: 3 });
    kit.post(0.082, 0.082, 0.035, 0, 0.058, 0, 0xfff6ee, { sides: 3 });
    kit.ball(0.022, 0, 0.105, 0, 0xd8323a);
  } },
  tea: { build: (kit, eaten) => cup(kit, 0x5f8a86, eaten ? 0x4a6f6b : 0x9fbf4a) },
  coffee: { build: (kit, eaten) => cup(kit, 0xf6ead2, eaten ? 0xe2d3b6 : 0x4a2a1c) },
};
// The table where the player sits, and where each dish goes: [x, z] from its middle, in sight of the camera.
const TABLE = { x: -6.2, y: 0.835, z: 10.5 };
const SPOTS = { water: [-0.3, 0.16], menu: [-0.14, 0.02], curry: [-0.2, -0.06], sandwich: [0.13, -0.02], cake: [-0.02, -0.28], tea: [-0.14, 0.24], coffee: [0.06, 0.22] };
const DOOR = { x: -5.24, z: 12, slide: 1.72 }; // it slides behind the window on the left

// Where the person holds it out: in his hand.
const OFFERED = { 'store-person': [0.25, 1.075, -0.36] };

// Down the middle of the street from the shrine, then across to the place.
const shrine = CHARACTERS.find((c) => c.place === 'shrine');
const WAYS = {
  'way-station': { z: STREET.south - 1.9, x: 4.4 },
  'way-store': { z: 0.5, x: 4.4 },
  'way-cafe': { z: 12, x: -4.4 },
};
const GAP = 1.1; // metres between two lights

function lights({ x, z }) {
  const spots = [];
  for (let at = shrine.z + 1.5; at < z; at += GAP) spots.push([0, at]);
  for (let at = 0; at <= Math.abs(x); at += GAP) spots.push([Math.sign(x) * at, z]);
  const mesh = new THREE.InstancedMesh(
    new THREE.CircleGeometry(0.17, 14).rotateX(-Math.PI / 2),
    tinted(new THREE.MeshBasicMaterial(), 0xffe9a0), spots.length);
  const place = new THREE.Matrix4();
  spots.forEach(([sx, sz], i) => {
    const onPavement = Math.abs(sx) > STREET.roadHalfWidth;
    mesh.setMatrixAt(i, place.makeTranslation(sx, onPavement ? 0.11 : sz < STREET.north ? 0.09 : 0.035, sz));
  });
  mesh.computeBoundingSphere();
  return mesh;
}

export function makeThings(scene, people, hero) {
  const built = new Map();
  const offered = new Map(); // person's id to the thing they hold out
  let way = null;
  const table = new THREE.Group();
  table.position.set(TABLE.x, TABLE.y, TABLE.z);
  const doorKit = new Kit();
  addCafeDoor(doorKit);
  const door = doorKit.build('cafe-door');
  door.position.set(DOOR.x, 0, DOOR.z);
  door.rotation.y = Math.PI / 2;
  door.traverse((part) => { part.castShadow = false; });
  scene.add(table, door);
  let slid = 0, laid = '';

  function make(name) {
    if (!built.has(name)) {
      const kit = new Kit();
      THINGS[name].build(kit);
      const thing = kit.build(name);
      thing.traverse((part) => { part.castShadow = false; }); // the town's shadows are drawn once
      built.set(name, thing);
    }
    return dressKit(built.get(name).clone());
  }

  function showWay(name) {
    if (way?.name === name) return;
    if (way) { scene.remove(way.mesh); way.mesh.geometry.dispose(); way.mesh.material.dispose(); way.mesh.dispose(); }
    way = { name, mesh: lights(WAYS[name]) };
    scene.add(way.mesh);
  }

  return {
    // The person holds this out, or nothing. Lights that show the way come on at once.
    offer(personId, name) {
      if (WAYS[name]) { showWay(name); return; }
      const old = offered.get(personId);
      if (old?.name === name) return;
      old?.removeFromParent();
      offered.delete(personId);
      if (!name) return;
      const thing = make(name);
      thing.position.set(...OFFERED[personId]);
      if (name.startsWith('umbrella')) { thing.rotation.z = -0.6; thing.scale.setScalar(0.6); } // small and leaning out, to fit beside his head on a phone
      people.find((p) => p.name === personId).add(thing);
      offered.set(personId, thing);
    },
    // What is on the café table: { items, eaten }, or null to clear it.
    setTable(now) {
      const wanted = JSON.stringify(now);
      if (wanted === laid) return;
      laid = wanted;
      for (const old of [...table.children]) { old.removeFromParent(); old.traverse((part) => part.geometry?.dispose()); }
      for (const id of now?.items ?? []) {
        const kit = new Kit();
        DISHES[id].build(kit, now.eaten);
        const dish = kit.build(id);
        dish.position.set(SPOTS[id][0], 0, SPOTS[id][1]);
        dish.traverse((part) => { part.castShadow = false; });
        table.add(dish);
      }
    },
    moveDoor(open, dt) {
      if (Math.abs(open - slid) < 0.001) return;
      slid += (open - slid) * (1 - Math.exp(-dt * 8));
      door.position.z = DOOR.z + slid * DOOR.slide;
    },
    isOffered: (personId) => offered.has(personId),
    // The customer takes it, when the player is the staff.
    handOver(name) {
      for (const hand of hero.theirHands) hand.clear();
      if (THINGS[name]) hero.theirHands[THINGS[name].hand].add(make(name));
    },
    // The player walks away with it.
    give(name) {
      if (!THINGS[name]) return;
      const hand = hero.hands[THINGS[name].hand];
      hand.clear();
      hand.add(make(name));
    },
  };
}
