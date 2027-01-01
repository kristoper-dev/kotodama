// The only things that move by themselves: paper lanterns swaying and petals falling.
// With reduced motion on, the lanterns hang still and the petals are hidden.
import * as THREE from '../three.js';
import { seeded } from './kit.js';
import { keepLines } from './print.js';
import { currentLook, onLook, paint, tinted } from './paint.js';

const LANTERN_ROWS = [14.4, 4.2, -5.2, -10.8, -18.4];
const PER_ROW = 6;
const PETALS = 46;
const PRINT_PETALS = 110; // along the whole street, and slower

export function makeMovingThings() {
  const group = new THREE.Group();
  const dummy = new THREE.Object3D();
  const count = LANTERN_ROWS.length * PER_ROW;

  // Lanterns hang from a cord across the street. The shape's top is at 0 so it swings from there.
  const plain = new THREE.MeshBasicMaterial(), ribbed = new THREE.MeshBasicMaterial({ map: paperRibs() });
  const body = new THREE.SphereGeometry(0.21, 9, 7).scale(1, 1.25, 1).translate(0, -0.36, 0);
  const cap = new THREE.CylinderGeometry(0.1, 0.1, 0.58, 8).translate(0, -0.36, 0);
  const roundBody = new THREE.SphereGeometry(0.21, 20, 14).scale(1, 1.25, 1).translate(0, -0.36, 0), roundCap = new THREE.CylinderGeometry(0.1, 0.1, 0.58, 16).translate(0, -0.36, 0);
  const lanterns = new THREE.InstancedMesh(body, plain, count);
  const caps = new THREE.InstancedMesh(cap, tinted(new THREE.MeshBasicMaterial(), 0x3a2530), count);
  const spots = [], cord = [], colors = [];
  LANTERN_ROWS.forEach((z, row) => {
    const at = (t) => [(t - 0.5) * 10, 5.0 - 0.55 * 4 * t * (1 - t), z];
    for (let k = 0; k < 14; k++) cord.push(...at(k / 14), ...at((k + 1) / 14));
    for (let i = 0; i < PER_ROW; i++) {
      colors.push((i + row) % 2 ? 0xff8a5c : 0xffd894);
      spots.push([...at((i + 0.8) / (PER_ROW + 0.6)), row * 1.7 + i * 0.6]);
    }
  });
  const color = new THREE.Color();
  onLook((look) => {
    lanterns.material = look === 'print' ? ribbed : plain;
    lanterns.geometry = look === 'print' ? roundBody : body;
    caps.geometry = look === 'print' ? roundCap : cap;
    colors.forEach((hex, i) => lanterns.setColorAt(i, color.setHex(paint(hex))));
    lanterns.instanceColor.needsUpdate = true;
  });
  const cordGeometry = new THREE.BufferGeometry();
  cordGeometry.setAttribute('position', new THREE.Float32BufferAttribute(cord, 3));
  const cords = new THREE.LineSegments(cordGeometry), cordPlain = tinted(new THREE.LineBasicMaterial(), 0x2c2a40);
  const cordThin = keepLines(tinted(new THREE.LineBasicMaterial({ transparent: true }), 0x2c2a40));
  onLook((look) => { cords.material = look === 'print' ? cordThin : cordPlain; });
  group.add(lanterns, caps, cords);

  const petalShape = new THREE.PlaneGeometry(0.09, 0.06);
  const petals = new THREE.InstancedMesh(petalShape, tinted(new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), 0xf7bccb), PETALS);
  const printPetals = new THREE.InstancedMesh(new THREE.CircleGeometry(0.045, 7).scale(1, 0.62, 1),
    keepLines(tinted(new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, transparent: true, opacity: 0.95 }), 0xf7bccb)), PRINT_PETALS);
  petals.frustumCulled = printPetals.frustumCulled = false;
  const rand = seeded(77);
  const drift = Array.from({ length: PETALS }, () => ({ x: -9.5 + rand() * 13, z: -31 + rand() * 13, phase: rand() * 5, speed: 0.35 + rand() * 0.3 }));
  const printDrift = Array.from({ length: PRINT_PETALS }, () => ({ x: -7 + rand() * 14, z: -36 + rand() * 62, phase: rand() * 30, speed: 0.16 + rand() * 0.16 }));
  group.add(petals, printPetals);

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
    const print = currentLook() === 'print';
    petals.visible = !reduced && !print;
    printPetals.visible = !reduced && print;
    if (reduced) return;
    if (print) {
      placeLanterns(time * 0.6);
      drop(printPetals, printDrift, time * 0.55, 5.4, time);
      return;
    }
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

  // The print's petals: each rocks slowly from side to side as it sinks.
  function drop(mesh, list, turn, from, time) {
    list.forEach((p, i) => {
      const rock = Math.sin(turn * 1.7 + p.phase * 3);
      dummy.position.set(p.x + rock * 0.5 + Math.sin(turn * 0.4 + p.phase) * 0.8, from - ((time * p.speed + p.phase) % from), p.z + Math.cos(turn + p.phase) * 0.5);
      dummy.rotation.set(turn + p.phase, p.phase * 2, rock * 0.8);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }

  placeLanterns(0);
  return { group, update };
}

// Folded paper over thin hoops, brightest in the middle where the flame is.
function paperRibs() {
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 128;
  const ctx = canvas.getContext('2d'), g = ctx.createLinearGradient(0, 0, 0, 128);
  for (const [at, light] of [[0, 168], [0.3, 235], [0.55, 255], [0.8, 226], [1, 160]]) g.addColorStop(at, `rgb(${light}, ${light}, ${light})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 4, 128);
  ctx.fillStyle = 'rgba(70, 62, 92, 0.5)';
  for (let y = 22; y < 112; y += 11) ctx.fillRect(0, y, 4, 2);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}
