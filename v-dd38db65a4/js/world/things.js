// What changes in the town when a talk works: a cup on the tray, an umbrella to carry, lights that show the way.
// Quests name these in `held`. Each is built the first time it is needed, and lasts until the page is reloaded.
import * as THREE from '../three.js';
import { CHARACTERS, STREET } from '../layout.js';
import { Kit } from './kit.js';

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
  tea: { hand: LEFT, build: (kit) => cup(kit, 0x5f8a86, 0x9fbf4a) },
  water: { hand: LEFT, build: (kit) => cup(kit, 0xcfe6f2, 0x8fd0ee) },
  coffee: { hand: LEFT, build: (kit) => { cup(kit, 0xf6ead2, 0x4a2a1c); kit.box(0.03, 0.05, 0.015, 0.065, 0.035, 0, 0xf6ead2); } },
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

// Where the person holds it out: on her tray, or in his hand.
const OFFERED = { 'cafe-person': [0, 1.055, -0.42], 'store-person': [0.25, 1.075, -0.36] };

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
    new THREE.MeshBasicMaterial({ color: 0xffe9a0 }), spots.length);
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

  function make(name) {
    if (!built.has(name)) {
      const kit = new Kit();
      THINGS[name].build(kit);
      const thing = kit.build(name);
      thing.traverse((part) => { part.castShadow = false; }); // the town's shadows are drawn once
      built.set(name, thing);
    }
    return built.get(name).clone();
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
    isOffered: (personId) => offered.has(personId),
    // The player walks away with it.
    give(name) {
      if (!THINGS[name]) return;
      const hand = hero.hands[THINGS[name].hand];
      hand.clear();
      hand.add(make(name));
    },
  };
}
