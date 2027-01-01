// Which look is on right now, and the colours that go with it. The colours themselves are in looks.js.
import { DEFAULT_LOOK, inkFor } from '../looks.js';

let look = DEFAULT_LOOK;
const listeners = new Set();

export const currentLook = () => look;

// A model's colour in the look that is on. `hex` is its evening value, such as 0x7a4a35.
export const paint = (hex) => inkFor(look, hex);

// The same for writing and drawing on a flat picture: an evening colour such as #7a4a35 in, its ink out.
export const paintText = (text) => (/^#[0-9a-f]{6}$/i.test(text) ? `#${paint(parseInt(text.slice(1), 16)).toString(16).padStart(6, '0')}` : text);

// Runs `dress(look)` now and every time the look changes.
// Give the geometry or material it is about as `owner`, and it stops when that is thrown away.
export function onLook(dress, owner) {
  dress(look);
  listeners.add(dress);
  owner?.addEventListener('dispose', () => listeners.delete(dress));
}

// A plain material in one colour that follows the look.
export function tinted(material, hex) {
  onLook(() => material.color.setHex(paint(hex)), material);
  return material;
}

export function setLook(next) {
  if (next === look) return;
  look = next;
  for (const dress of listeners) dress(look);
}
