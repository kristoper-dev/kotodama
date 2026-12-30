// Evening light: a soft sky, a few real lamps, and cheap painted glows for the rest.
import * as THREE from '../three.js';
import { PROPS } from '../layout.js';

export function addLights(scene) {
  scene.add(new THREE.HemisphereLight(0xb9aee8, 0x6a5468, 2.0));

  const evening = new THREE.DirectionalLight(0xc3c8ff, 1.25); // cool light, casts the shadows
  evening.position.set(16, 30, 22);
  evening.target.position.set(0, 0, -6);
  evening.castShadow = true;
  evening.shadow.mapSize.set(2048, 2048);
  Object.assign(evening.shadow.camera, { left: -38, right: 38, top: 34, bottom: -34, near: 1, far: 95 });
  evening.shadow.bias = -0.0008;
  evening.shadow.normalBias = 0.05;
  scene.add(evening, evening.target);

  const sunset = new THREE.DirectionalLight(0xff9a68, 1.3); // last warm light from behind the shrine
  sunset.position.set(-14, 9, -30);
  scene.add(sunset);

  for (const [hex, power, x, y, z, reach] of [
    [0xffb765, 26, -3.2, 2.2, 12, 13], [0xdff6ff, 24, 3.2, 2.5, 0.5, 14], [0xffa95c, 22, 0, 2.8, -30.6, 14],
  ]) {
    const lamp = new THREE.PointLight(hex, power, reach, 1.7);
    lamp.position.set(x, y, z);
    scene.add(lamp);
  }
  addGlows(scene);
}

function glowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.4)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}

function addGlows(scene) {
  const map = glowTexture();
  const settings = (color, opacity) => ({ map, color, opacity, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const pool = (x, z, w, d, color, opacity) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial(settings(color, opacity)));
    mesh.position.set(x, 0.12, z);
    mesh.renderOrder = 1;
    scene.add(mesh);
  };
  const halo = (x, y, z, size, color, opacity) => {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial(settings(color, opacity)));
    sprite.position.set(x, y, z);
    sprite.scale.setScalar(size);
    sprite.renderOrder = 3;
    scene.add(sprite);
  };
  for (const p of PROPS) {
    if (p.kind === 'pole') {
      const x = p.x - Math.sign(p.x) * 1.1;
      halo(x, 4.58, p.z, 1.9, 0xffd592, 0.55);
      pool(x, p.z, 6.5, 6.5, 0xffc078, 0.3);
    }
    if (p.kind === 'stoneLantern') { halo(p.x, 1.58, p.z, 1.7, 0xffb35c, 0.5); pool(p.x, p.z, 3.2, 3.2, 0xffa850, 0.28); }
    if (p.kind === 'vending') pool(3.6, p.z, 2.4, 2.2, 0xbfe4ff, 0.22);
  }
}
