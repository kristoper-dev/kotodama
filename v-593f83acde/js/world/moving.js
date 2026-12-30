// The only things that move by themselves: paper lanterns swaying and petals falling.
// With reduced motion on, the lanterns hang still and the petals are hidden.
import * as THREE from '../three.js';
import { seeded } from './kit.js';

const LANTERN_ROWS = [14.4, 4.2, -5.2, -10.8, -18.4];
const PER_ROW = 6;
const PETALS = 46;

export function makeMovingThings() {
  const group = new THREE.Group();
  const dummy = new THREE.Object3D();
  const count = LANTERN_ROWS.length * PER_ROW;

  // Lanterns hang from a cord across the street. The shape's top is at 0 so it swings from there.
  const body = new THREE.SphereGeometry(0.21, 9, 7).scale(1, 1.25, 1).translate(0, -0.36, 0);
  const cap = new THREE.CylinderGeometry(0.1, 0.1, 0.58, 8).translate(0, -0.36, 0);
  const lanterns = new THREE.InstancedMesh(body, new THREE.MeshBasicMaterial(), count);
  const caps = new THREE.InstancedMesh(cap, new THREE.MeshBasicMaterial({ color: 0x3a2530 }), count);
  const spots = [], cord = [];
  LANTERN_ROWS.forEach((z, row) => {
    const at = (t) => [(t - 0.5) * 10, 5.0 - 0.55 * 4 * t * (1 - t), z];
    for (let k = 0; k < 14; k++) cord.push(...at(k / 14), ...at((k + 1) / 14));
    for (let i = 0; i < PER_ROW; i++) {
      lanterns.setColorAt(spots.length, new THREE.Color((i + row) % 2 ? 0xff8a5c : 0xffd894));
      spots.push([...at((i + 0.8) / (PER_ROW + 0.6)), row * 1.7 + i * 0.6]);
    }
  });
  const cordGeometry = new THREE.BufferGeometry();
  cordGeometry.setAttribute('position', new THREE.Float32BufferAttribute(cord, 3));
  group.add(lanterns, caps, new THREE.LineSegments(cordGeometry, new THREE.LineBasicMaterial({ color: 0x2c2a40 })));

  const petalShape = new THREE.PlaneGeometry(0.09, 0.06);
  const petals = new THREE.InstancedMesh(petalShape, new THREE.MeshBasicMaterial({ color: 0xf7bccb, side: THREE.DoubleSide }), PETALS);
  petals.frustumCulled = false;
  const rand = seeded(77);
  const drift = Array.from({ length: PETALS }, () => ({ x: -9.5 + rand() * 13, z: -31 + rand() * 13, phase: rand() * 5, speed: 0.35 + rand() * 0.3 }));
  group.add(petals);

  function placeLanterns(time) {
    spots.forEach(([x, y, z, phase], i) => {
      dummy.position.set(x, y, z);
      dummy.rotation.set(Math.sin(time * 1.1 + phase) * 0.09, 0, Math.sin(time * 0.8 + phase * 1.3) * 0.05);
      dummy.updateMatrix();
      lanterns.setMatrixAt(i, dummy.matrix);
      caps.setMatrixAt(i, dummy.matrix);
    });
    lanterns.instanceMatrix.needsUpdate = caps.instanceMatrix.needsUpdate = true;
  }

  function update(time, reduced) {
    petals.visible = !reduced;
    if (reduced) return;
    placeLanterns(time);
    drift.forEach((p, i) => {
      const y = 4.6 - ((time * p.speed + p.phase) % 4.6);
      dummy.position.set(p.x + Math.sin(time * 0.7 + p.phase * 3) * 0.6, y, p.z + Math.cos(time * 0.5 + p.phase) * 0.4);
      dummy.rotation.set(time * 1.3 + p.phase, time + p.phase, 0);
      dummy.updateMatrix();
      petals.setMatrixAt(i, dummy.matrix);
    });
    petals.instanceMatrix.needsUpdate = true;
  }

  placeLanterns(0);
  return { group, update };
}
