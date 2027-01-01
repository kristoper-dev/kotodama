// Everything far away: sunset sky, stars, moon, clouds, hills and distant rooftops.
import * as THREE from '../three.js';
import { LOOKS } from '../looks.js';
import { seeded } from './kit.js';
import { onLook } from './paint.js';
import { keepLines, printSky } from './print.js';

const OLD = LOOKS.evening, NEW = LOOKS.print;

export function makeSky() {
  const geometry = new THREE.SphereGeometry(170, 32, 24);
  const stops = OLD.sky.map(([y, hex]) => [y, new THREE.Color(hex)]);
  const { position } = geometry.attributes;
  const colors = [], c = new THREE.Color();
  for (let i = 0; i < position.count; i++) {
    // Warmest behind the shrine, cooler over the railway.
    const y = position.getY(i) / 170 + (position.getZ(i) / 170) * OLD.lean;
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
  const starPoints = new THREE.Points(starGeometry, keepLines(new THREE.PointsMaterial({ size: 2, sizeAttenuation: false, fog: false, transparent: true, depthWrite: false })));
  starPoints.renderOrder = -1;

  const evening = new THREE.Group();
  evening.add(sky);
  const flat = (hex, opacity = 1) => new THREE.MeshBasicMaterial({ color: hex, fog: false, transparent: opacity < 1, opacity, depthWrite: opacity === 1 });

  const moon = new THREE.Mesh(new THREE.CircleGeometry(5, 32), flat(OLD.moon));
  moon.position.set(42, 62, -120);
  moon.lookAt(0, 0, 0);
  evening.add(moon);

  // Thin clouds catching the last light.
  for (const [i, [x, y, z, w]] of [[-55, 34, -125, 46], [-30, 27, -130, 30], [48, 38, -122, 40], [70, 24, -115, 34], [-80, 45, 90, 50], [60, 40, 110, 44]].entries()) {
    const cloud = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), flat(OLD.clouds[i], 0.55));
    cloud.scale.set(w / 2, 1.5, 5);
    cloud.position.set(x, y, z);
    cloud.lookAt(0, y, 0);
    evening.add(cloud);
  }

  const print = new THREE.Group();
  const fade = printSky(geometry);
  fade.renderOrder = -2;
  print.add(fade, printMoon(), ...printClouds(), mountains(NEW.mountains.far, 138, 13, 3), mountains(NEW.mountains.near, 118, 7, 11));

  const far = new THREE.Group();
  far.add(evening, print, starPoints);
  onLook((look) => {
    evening.visible = look === 'evening';
    print.visible = look === 'print';
    starPoints.material.color.setHex(LOOKS[look].stars.color);
    starPoints.material.opacity = LOOKS[look].stars.opacity;
  });
  return far;
}

// --- The print's far distance ---

function printMoon() {
  const moon = new THREE.Mesh(new THREE.CircleGeometry(7.5, 48), new THREE.MeshBasicMaterial({ color: NEW.moon, fog: false, depthWrite: false }));
  moon.position.set(46, 58, -124);
  moon.lookAt(0, 0, 0);
  moon.renderOrder = -1;
  return moon;
}

// Long flat bands of cloud with a clean upper edge, fading away below.
function printClouds() {
  const rand = seeded(31), width = 1024, height = 256;
  const clouds = [[-46, 33, -132, 120, 20, 0], [52, 47, -128, 110, 17, 0], [30, 24, -138, 130, 13, 1], [-95, 42, 84, 130, 20, 2], [88, 36, 92, 120, 17, 2]];
  return clouds.map(([x, y, z, w, h, color]) => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    for (let band = 0; band < 5; band++) {
      const top = 24 + band * 42, left = rand() * width * 0.4, long = width * (0.35 + rand() * 0.25), thick = 20 + rand() * 18;
      const g = ctx.createLinearGradient(0, top, 0, top + thick);
      g.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
      g.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(left, top + thick);
      for (let t = 0; t <= 1.001; t += 0.02) ctx.lineTo(left + t * long, top + thick * (1 - Math.min(1, Math.sin(t * Math.PI) ** 0.4)) + Math.sin(t * 17 + band) * 2.5);
      ctx.lineTo(left + long, top + thick);
      ctx.fill();
    }
    const material = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas), color: NEW.clouds[color], transparent: true, opacity: 0.75, fog: false, depthWrite: false, side: THREE.DoubleSide });
    const cloud = new THREE.Mesh(new THREE.PlaneGeometry(w, h), keepLines(material));
    cloud.position.set(x, y, z);
    cloud.lookAt(0, y, 0);
    cloud.renderOrder = -1;
    return cloud;
  });
}

// A ring of soft mountains that sinks into mist at the foot.
function mountains(hex, radius, height, seed) {
  const rand = seeded(seed), waves = [2, 3, 5, 9, 17, 31].map((n) => [n, rand() * 7, 1 / (n + 2) ** 0.75]);
  const around = 200, positions = [], colors = [], top = new THREE.Color(hex), foot = new THREE.Color(NEW.mountains.mist);
  const ridge = (a) => height * (0.95 + waves.reduce((sum, [n, shift, size]) => sum + Math.sin(a * n + shift) * size, 0));
  for (let i = 0; i < around; i++) {
    const corners = [i, i + 1].map((k) => { const a = (k / around) * Math.PI * 2; return [Math.cos(a) * radius, Math.max(2, ridge(a)), Math.sin(a) * radius]; });
    const [[x0, y0, z0], [x1, y1, z1]] = corners;
    positions.push(x0, -4, z0, x1, -4, z1, x1, y1, z1, x0, -4, z0, x1, y1, z1, x0, y0, z0);
    for (const c of [foot, foot, top, foot, top, top]) colors.push(...c.toArray());
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  // See-through only so that it keeps the sky's number: prints leave far mountains without an outline.
  const mesh = new THREE.Mesh(geometry, keepLines(new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, transparent: true, depthWrite: false, side: THREE.DoubleSide })));
  mesh.renderOrder = -1;
  return mesh;
}

export function addDistance(kit) {
  const rand = seeded(23);
  // Two rows of hills all the way round.
  for (const [radius, hex, height, count] of [[112, 0x75597f, 24, 26], [84, 0x4f4a70, 15, 24]]) {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2, h = height * (0.6 + rand() * 0.6);
      kit.post(0, h * 1.5 + 6, h, Math.cos(a) * radius, -1, Math.sin(a) * radius - 5, hex, { sides: 6, ry: rand() * 3, batch: 'glow', look: 'evening' });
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
