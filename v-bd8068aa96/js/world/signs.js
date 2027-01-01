// Flat signs with writing on them, drawn with the device's own Japanese font.
// The Japanese here is AI-written. Its check status is in docs/ROADMAP.md.
import * as THREE from '../three.js';
import { currentLook, onLook, paintText } from './paint.js';
import { keepLines } from './print.js';

const FONTS = {
  evening: '"Hiragino Maru Gothic ProN", "Hiragino Sans", "Yu Gothic", "Noto Sans JP", "Noto Sans CJK JP", sans-serif',
  // Closer to the brush, and the letter shapes that school books use.
  print: '"YuKyokasho", "Klee", "Hiragino Mincho ProN", "Yu Mincho", "Noto Serif JP", "Noto Serif CJK JP", serif',
};

// `draw(ctx, width, height, write)` paints the sign. Sizes are in metres.
function makeSign(scene, { w, h, x, y, z, ry = 0, rx = 0, seeThrough = false }, draw) {
  const canvas = document.createElement('canvas');
  const scale = Math.min(200, 1024 / Math.max(w, h));
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const ctx = canvas.getContext('2d');
  const write = (text, cx, cy, size, fill, vertical = false) => {
    ctx.fillStyle = paintText(fill);
    ctx.font = `700 ${size * canvas.height}px ${FONTS[currentLook()]}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (!vertical) { ctx.fillText(text, cx * canvas.width, cy * canvas.height, canvas.width * 0.94); return; }
    [...text].forEach((ch, i) => {
      ctx.fillText(ch, cx * canvas.width, (cy + (i - (text.length - 1) / 2) * size * 1.12) * canvas.height);
    });
  };
  const map = new THREE.CanvasTexture(canvas);
  onLook(() => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    draw(ctx, canvas.width, canvas.height, write);
    map.needsUpdate = true;
  });
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const material = new THREE.MeshBasicMaterial({ map, transparent: seeThrough, depthWrite: !seeThrough });
  if (seeThrough) keepLines(material);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, 0, 'YXZ');
  scene.add(mesh);
  return { mesh, w, h };
}

const fill = (ctx, w, h, c) => { ctx.fillStyle = paintText(c); ctx.fillRect(0, 0, w, h); };

// Returns the signs, named as in signs-to-read.js, so the player can practise reading them.
export function addSigns(scene) {
  const signs = [];
  const add = (id, place, draw) => signs.push({ id, ...makeSign(scene, place, draw) });
  const EAST = Math.PI / 2, WEST = -Math.PI / 2;

  // Café: 喫茶 (kissa) = café. よりみち灯 (yorimichi-tou) = invented name, "stop-by light".
  add('cafe-front', { w: 5.2, h: 0.72, x: -4.8, y: 3.12, z: 12, ry: EAST }, (ctx, w, h, write) => {
    fill(ctx, w, h, '#4a2a22');
    write('喫茶  よりみち灯', 0.5, 0.53, 0.62, '#ffdf9e');
  });
  for (const [z, ry] of [[7.62, 0], [7.38, Math.PI]]) {
    add('cafe-hanging', { w: 0.62, h: 1.5, x: -4.55, y: 4.05, z, ry }, (ctx, w, h, write) => {
      fill(ctx, w, h, '#ffd98f');
      ctx.strokeStyle = paintText('#7a3b26'); ctx.lineWidth = w * 0.07; ctx.strokeRect(0, 0, w, h);
      write('喫茶', 0.5, 0.5, 0.3, '#6b2f1f', true);
    });
  }
  // コーヒー (kōhī) = coffee, ケーキ (kēki) = cake
  add('cafe-menu', { w: 0.5, h: 0.72, x: -3.935, y: 0.62, z: 13.3, ry: EAST, rx: -0.12 }, (ctx, w, h, write) => {
    fill(ctx, w, h, '#2c3a36');
    write('コーヒー', 0.5, 0.3, 0.15, '#fff1d0');
    write('ケーキ', 0.5, 0.62, 0.15, '#ffc9a8');
  });

  // Store: ツキノワマート (Tsukinowa Māto) = invented name, "Moon Ring Mart".
  add('store-front', { w: 12.6, h: 0.86, x: 4.62, y: 3.34, z: 0.5, ry: WEST }, (ctx, w, h, write) => {
    fill(ctx, w, h, '#f7fbff');
    ctx.fillStyle = paintText('#23877f'); ctx.fillRect(0, h * 0.8, w, h * 0.2);
    ctx.fillStyle = paintText('#f3b93f'); ctx.fillRect(0, h * 0.72, w, h * 0.08);
    ctx.beginPath(); ctx.arc(w * 0.345, h * 0.37, h * 0.25, 0, 7); ctx.fillStyle = paintText('#f3b93f'); ctx.fill();
    ctx.beginPath(); ctx.arc(w * 0.354, h * 0.33, h * 0.19, 0, 7); ctx.fillStyle = paintText('#f7fbff'); ctx.fill();
    write('ツキノワマート', 0.53, 0.38, 0.56, '#1d6f69');
  });

  // Shrine: ことのは神社 (Kotonoha Jinja) = invented name, "Shrine of Words".
  add('shrine-gate', { w: 0.72, h: 1.3, x: 0, y: 4.32, z: -23.34 }, (ctx, w, h, write) => {
    fill(ctx, w, h, '#2a2530');
    ctx.strokeStyle = paintText('#d9a441'); ctx.lineWidth = w * 0.09; ctx.strokeRect(0, 0, w, h);
    write('ことのは', 0.66, 0.5, 0.17, '#f6d68a', true);
    write('神社', 0.3, 0.5, 0.2, '#f6d68a', true);
  });

  // Road marking: 止まれ (tomare) = stop. Reads correctly when walking towards the crossing.
  add('road-stop', { w: 2.2, h: 3.4, x: -1.45, y: 0.012, z: 23.0, rx: -Math.PI / 2, ry: Math.PI, seeThrough: true },
    (ctx, w, h, write) => write('止まれ', 0.5, 0.5, 0.27, 'rgba(226,222,236,0.62)', true));
  return signs;
}
