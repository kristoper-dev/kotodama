// A small modelling kit. Every model in the game is made from these few shapes.
// All shapes are joined into a few big meshes, which is what keeps the game fast on a phone.
//
// `y` always means the BOTTOM of a shape, so things are easy to stand on the ground.
import * as THREE from '../three.js';

const color = new THREE.Color();

export class Kit {
  constructor() {
    this.batches = { matte: [], glow: [], glass: [] };
    this.stack = [new THREE.Matrix4()];
  }

  // Build something in its own local space, placed at x, y, z and turned by ry.
  at(x, y, z, ry, build) {
    const place = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z);
    this.stack.push(this.stack.at(-1).clone().multiply(place));
    build();
    this.stack.pop();
  }

  add(geometry, hex, x, y, z, { rx = 0, ry = 0, rz = 0, batch = 'matte' } = {}) {
    const flat = geometry.index ? geometry.toNonIndexed() : geometry;
    const local = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z);
    flat.applyMatrix4(this.stack.at(-1).clone().multiply(local));
    this.batches[batch].push({ positions: flat.attributes.position.array, hex });
  }

  box(w, h, d, x, y, z, hex, options) {
    this.add(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), hex, x, y, z, options);
  }

  // A cylinder, cone (rTop = 0) or post, with few sides for the low-poly look.
  post(rTop, rBottom, h, x, y, z, hex, options = {}) {
    this.add(new THREE.CylinderGeometry(rTop, rBottom, h, options.sides ?? 8).translate(0, h / 2, 0), hex, x, y, z, options);
  }

  ball(r, x, y, z, hex, options = {}) {
    const g = new THREE.IcosahedronGeometry(r, options.detail ?? 1);
    g.scale(options.sx ?? 1, options.sy ?? 1, options.sz ?? 1);
    this.add(g, hex, x, y, z, options);
  }

  // A pitched roof. The ridge runs along x.
  gable(w, h, d, x, y, z, hex, options) {
    const a = [-w / 2, 0, d / 2], b = [w / 2, 0, d / 2], c = [w / 2, 0, -d / 2], e = [-w / 2, 0, -d / 2];
    const r1 = [-w / 2, h, 0], r2 = [w / 2, h, 0];
    const faces = [a, b, r2, a, r2, r1, c, e, r1, c, r1, r2, b, c, r2, e, a, r1, a, e, c, a, c, b];
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(faces.flat(), 3));
    this.add(g, hex, x, y, z, options);
  }

  // A four-sided sloping roof with a flat top.
  hip(w, d, h, top, x, y, z, hex, options) {
    const g = new THREE.CylinderGeometry(top * Math.SQRT1_2, Math.SQRT1_2, h, 4).rotateY(Math.PI / 4);
    g.scale(w, 1, d).translate(0, h / 2, 0);
    this.add(g, hex, x, y, z, options);
  }

  // Turns everything added so far into finished meshes.
  build(name) {
    const group = new THREE.Group();
    group.name = name;
    for (const [batch, shapes] of Object.entries(this.batches)) {
      if (!shapes.length) continue;
      const total = shapes.reduce((n, s) => n + s.positions.length, 0);
      const positions = new Float32Array(total), colors = new Float32Array(total);
      let offset = 0;
      for (const s of shapes) {
        positions.set(s.positions, offset);
        color.setHex(s.hex);
        for (let i = 0; i < s.positions.length; i += 3) color.toArray(colors, offset + i);
        offset += s.positions.length;
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geometry.computeVertexNormals();
      const mesh = new THREE.Mesh(geometry, MATERIALS[batch]);
      mesh.name = `${name}-${batch}`;
      mesh.castShadow = mesh.receiveShadow = batch === 'matte';
      if (batch === 'glass') mesh.renderOrder = 2;
      group.add(mesh);
    }
    return group;
  }
}

const MATERIALS = {
  matte: new THREE.MeshLambertMaterial({ vertexColors: true }),
  glow: new THREE.MeshBasicMaterial({ vertexColors: true }), // lit windows, lamps, signs
  glass: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.13, depthWrite: false }),
};

// Random numbers that come out the same every time, so the town never changes.
export function seeded(seed) {
  let n = seed * 7919 + 17;
  return () => {
    n = (n * 16807) % 2147483647;
    return n / 2147483647;
  };
}
