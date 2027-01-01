// The writing board on the street, with a sheet that shows the letters the player has written.
import * as THREE from '../three.js';
import { STROKES, SQUARE } from '../strokes.js';
import { WORDS } from '../letters.js';

const WOOD = 0x7a4a35, LIGHT_WOOD = 0xa56f48, ROOF = 0x3f5a62;
export const SHEET = { width: 1.96, height: 1.02, middle: 1.42 }; // metres, and how high its middle is

// The wooden part, made with the rest of the street. It faces the road.
export function addWritingBoard(kit, p) {
  kit.at(p.x, 0.08, p.z, Math.PI / 2, () => {
    for (const s of [-1, 1]) kit.box(0.1, 2.12, 0.1, s * 1.05, 0, 0, WOOD);
    kit.box(2.1, 1.16, 0.06, 0, 0.76, 0, LIGHT_WOOD);
    kit.gable(2.6, 0.3, 0.72, 0, 2.08, 0, ROOF);
    kit.box(2.1, 0.05, 0.24, 0, 0.7, 0.12, WOOD); // a shelf with ink, paper and a brush
    kit.post(0.07, 0.06, 0.06, 0.7, 0.75, 0.14, 0x2a2530, { sides: 10 });
    kit.box(0.34, 0.03, 0.14, 0.3, 0.75, 0.13, 0xfaf6ee);
    kit.post(0.014, 0.018, 0.3, -0.45, 0.77, 0.14, 0xd9b070, { rz: Math.PI / 2, sides: 6 });
    kit.ball(0.024, -0.78, 0.77, 0.14, 0x2a2530, { sx: 1.8 });
  });
}

// One row for each word. Faint letters are still to be written.
export function makeSheet(scene, p) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = Math.round((1024 * SHEET.height) / SHEET.width);
  const ctx = canvas.getContext('2d'), map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(SHEET.width, SHEET.height), new THREE.MeshBasicMaterial({ map }));
  mesh.position.set(p.x + 0.035, SHEET.middle, p.z);
  mesh.rotation.y = Math.PI / 2;
  scene.add(mesh);
  let shown = null;

  return {
    // `written` is a list of the letters to show in ink.
    show(written) {
      const key = written.join('');
      if (key === shown) return;
      shown = key;
      const cell = canvas.height / 2 - 14, half = canvas.width / 2;
      ctx.fillStyle = '#f1e2c6';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.lineCap = ctx.lineJoin = 'round';
      const row = (kana, left, top, size) => [...kana].forEach((letter, i) => {
        ctx.save();
        ctx.translate(left + i * size, top);
        ctx.strokeStyle = 'rgba(122, 74, 53, 0.28)';
        ctx.lineWidth = 2;
        ctx.strokeRect(3, 3, size - 6, size - 6);
        ctx.scale(size / SQUARE, size / SQUARE);
        ctx.lineWidth = 7;
        ctx.strokeStyle = written.includes(letter) ? '#2a2036' : 'rgba(90, 60, 60, 0.17)';
        for (const d of STROKES[letter]) ctx.stroke(new Path2D(d));
        ctx.restore();
      });
      const size = Math.min(cell, half / 4.3), gap = (canvas.height - size * 2) / 3;
      row(WORDS[0].kana, (half - size * 4) / 2 + 6, gap, size);
      row(WORDS[1].kana, half + (half - size * 4) / 2 - 6, gap, size);
      row(WORDS[2].kana, half - size, gap * 2 + size, size);
      map.needsUpdate = true;
    },
  };
}
