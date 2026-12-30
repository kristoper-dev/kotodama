// Everything far away: sunset sky, stars, moon, clouds, hills and distant rooftops.
import * as THREE from '../three.js';
import { seeded } from './kit.js';

export const HAZE = 0x9a6f8c; // distant things fade into this

export function makeSky() {
  const geometry = new THREE.SphereGeometry(170, 32, 24);
  const stops = [[-1, 0xe08a72], [0.0, 0xf0a077], [0.1, 0xd8808a], [0.26, 0x8d6296], [0.5, 0x4b4a86], [1, 0x252a5c]]
    .map(([y, hex]) => [y, new THREE.Color(hex)]);
  const { position } = geometry.attributes;
  const colors = [], c = new THREE.Color();
  for (let i = 0; i < position.count; i++) {
    // Warmest behind the shrine, cooler over the railway.
    const y = position.getY(i) / 170 + (position.getZ(i) / 170) * 0.07;
    const n = Math.max(1, stops.findIndex(([at]) => at >= Math.min(1, y)));
    const [y0, a] = stops[n - 1], [y1, b] = stops[n];
    c.lerpColors(a, b, THREE.MathUtils.clamp((y - y0) / (y1 - y0), 0, 1)).toArray(colors, i * 3);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const sky = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
  sky.renderOrder = -2;

  const rand = seeded(9);
  const stars = [];
  for (let i = 0; i < 150; i++) {
    const a = rand() * Math.PI * 2, h = 0.38 + rand() * 0.6, r = Math.sqrt(1 - h * h);
    stars.push(Math.cos(a) * r * 160, h * 160, Math.sin(a) * r * 160);
  }
  const starGeometry = new THREE.BufferGeometry();
  starGeometry.setAttribute('position', new THREE.Float32BufferAttribute(stars, 3));
  const starPoints = new THREE.Points(starGeometry, new THREE.PointsMaterial({ color: 0xfff2d8, size: 2, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.75, depthWrite: false }));
  starPoints.renderOrder = -1;

  const far = new THREE.Group();
  far.add(sky, starPoints);
  const flat = (hex, opacity = 1) => new THREE.MeshBasicMaterial({ color: hex, fog: false, transparent: opacity < 1, opacity, depthWrite: opacity === 1 });

  const moon = new THREE.Mesh(new THREE.CircleGeometry(5, 32), flat(0xfff0cf));
  moon.position.set(42, 62, -120);
  moon.lookAt(0, 0, 0);
  far.add(moon);

  // Thin clouds catching the last light.
  for (const [x, y, z, w, hex] of [[-55, 34, -125, 46, 0xf5b08f], [-30, 27, -130, 30, 0xf9c39a], [48, 38, -122, 40, 0xd98d9d], [70, 24, -115, 34, 0xf3a98c], [-80, 45, 90, 50, 0x8c6fa0], [60, 40, 110, 44, 0x9a78a6]]) {
    const cloud = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), flat(hex, 0.55));
    cloud.scale.set(w / 2, 1.5, 5);
    cloud.position.set(x, y, z);
    cloud.lookAt(0, y, 0);
    far.add(cloud);
  }
  return far;
}

export function addDistance(kit) {
  const rand = seeded(23);
  // Two rows of hills all the way round.
  for (const [radius, hex, height, count] of [[112, 0x75597f, 24, 26], [84, 0x4f4a70, 15, 24]]) {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2, h = height * (0.6 + rand() * 0.6);
      kit.post(0, h * 1.5 + 6, h, Math.cos(a) * radius, -1, Math.sin(a) * radius - 5, hex, { sides: 6, ry: rand() * 3, batch: 'glow' });
    }
  }
  // Rooftops of the rest of the town, behind the street.
  for (let i = 0; i < 38; i++) {
    const side = i % 2 ? 1 : -1;
    const z = 52 - (i / 38) * 104, x = side * (20 + rand() * 9), w = 5 + rand() * 3, h = 3.5 + rand() * 3;
    if (z < -20 && Math.abs(x) < 14) continue;
    addFarHouse(kit, x, z, w, h, rand);
  }
  for (let i = 0; i < 7; i++) {
    const x = -21 + i * 7, z = 38 + rand() * 3;
    addFarHouse(kit, x, z, 5.6, 3.6 + rand() * 2, rand);
    for (const s of [-1, 1]) {
      const lit = rand() > 0.35;
      kit.box(1.3, 1.1, 0.1, x + s * 1.2, 1.4, z - 3.02, lit ? 0xf3b56b : 0x39405f, { batch: 'glow' });
      kit.box(0.07, 1.1, 0.1, x + s * 1.2, 1.4, z - 3.06, 0x4b3f58);
    }
  }
  // Trees behind the shrine wall.
  for (let i = 0; i < 17; i++) {
    const x = -20 + i * 2.5, h = 5 + rand() * 4;
    kit.post(0.1, 1.9 + rand() * 0.7, h, x, 0.5, -44.5 - rand() * 4, [0x34506a, 0x2f4a5c, 0x3b4f6e][i % 3], { sides: 6, ry: i });
  }
}

function addFarHouse(kit, x, z, w, h, rand) {
  kit.box(w, h, 6, x, 0, z, [0x6d6580, 0x7c6b7c, 0x5f6482][Math.floor(rand() * 3)]);
  kit.gable(w + 0.8, 1.6, 7, x, h, z, [0x3b4262, 0x4b3f58][Math.floor(rand() * 2)]);
  if (rand() > 0.4) kit.box(1.1, 0.9, 6.1, x + (rand() - 0.5) * 2, h - 1.6, z, 0xf3b56b, { batch: 'glow' });
  if (rand() > 0.4) kit.box(w + 0.1, 0.9, 1.1, x, h - 1.6, z + (rand() - 0.5) * 2, 0xf3b56b, { batch: 'glow' });
}
