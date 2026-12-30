// Puts the whole town together.
import * as THREE from '../three.js';
import { Kit } from './kit.js';
import { addBuildings } from './buildings.js';
import { addShrine } from './shrine.js';
import { addGround, addCrossing, addProps, makeWires } from './props.js';
import { addSigns } from './signs.js';
import { addLights } from './lights.js';
import { makeSky, addDistance, HAZE } from './sky.js';
import { makePeople } from './people.js';
import { makeMovingThings } from './moving.js';

export function createTown(scene) {
  scene.fog = new THREE.Fog(HAZE, 30, 150);
  const kit = new Kit();
  addGround(kit);
  addCrossing(kit);
  addBuildings(kit);
  addShrine(kit);
  addProps(kit);
  addDistance(kit);
  scene.add(kit.build('town'), makeSky(), makeWires());
  const signs = addSigns(scene);
  addLights(scene);

  const people = makePeople();
  scene.add(...people);
  const moving = makeMovingThings();
  scene.add(moving.group);

  return { people, signs, update: moving.update };
}
