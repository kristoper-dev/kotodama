// Keeps the player out of solid things and inside the street.
// No drawing here, so it can be tested on its own (see tools/check_game_map.mjs).
import { STREET, SHRINE, BUILDINGS, GAPS, PROPS, CHARACTERS } from './layout.js';

const WALL = 0.5;

function box(id, x1, x2, z1, z2) {
  return { id, minX: Math.min(x1, x2), maxX: Math.max(x1, x2), minZ: Math.min(z1, z2), maxZ: Math.max(z1, z2) };
}

export function buildSolids() {
  const solids = [];
  const sign = (side) => (side === 'left' ? -1 : 1);

  for (const b of BUILDINGS) {
    const s = sign(b.side);
    solids.push({ ...box(b.id, s * STREET.halfWidth, s * (STREET.halfWidth + b.depth), b.from, b.to), blocksView: true, overhang: true });
  }
  for (const g of GAPS) {
    const s = sign(g.side);
    solids.push({ ...box('gap', s * STREET.halfWidth, s * (STREET.halfWidth + WALL), g.from, g.to), blocksView: true });
  }
  for (const p of [...PROPS, ...CHARACTERS]) {
    const id = p.id ?? p.kind;
    if (p.r) solids.push({ id, x: p.x, z: p.z, r: p.r });
    else solids.push(box(id, p.x - p.w / 2, p.x + p.w / 2, p.z - p.d / 2, p.z + p.d / 2));
  }

  // The railway barrier, and the wall around the shrine.
  const w = SHRINE.halfWidth;
  solids.push(box('barrier', -STREET.halfWidth, STREET.halfWidth, STREET.south - 1, STREET.south));
  solids.push(box('shrine-wall-west', -w, -w - WALL, SHRINE.south, SHRINE.north));
  solids.push(box('shrine-wall-east', w, w + WALL, SHRINE.south, SHRINE.north));
  solids.push(box('shrine-wall-north', -w, w, SHRINE.north, SHRINE.north - WALL));
  for (const s of solids) {
    if (/^(barrier|shrine-wall|shrineHall|vending)/.test(s.id)) s.blocksView = true;
    if (s.id === 'shrineHall') s.overhang = true;
  }
  return solids;
}

function pushOut(p, radius, s) {
  if (s.r) {
    const dx = p.x - s.x, dz = p.z - s.z;
    const reach = radius + s.r, dist = Math.hypot(dx, dz);
    if (dist >= reach) return false;
    if (dist < 1e-6) { p.x += reach; return true; }
    p.x = s.x + (dx / dist) * reach;
    p.z = s.z + (dz / dist) * reach;
    return true;
  }
  const nearX = Math.max(s.minX, Math.min(p.x, s.maxX));
  const nearZ = Math.max(s.minZ, Math.min(p.z, s.maxZ));
  const dx = p.x - nearX, dz = p.z - nearZ;
  const dist = Math.hypot(dx, dz);
  if (dist >= radius) return false;
  if (dist > 1e-6) {
    p.x = nearX + (dx / dist) * radius;
    p.z = nearZ + (dz / dist) * radius;
    return true;
  }
  // The centre is inside the box: leave by the closest side.
  const exits = [
    [p.x - s.minX, () => { p.x = s.minX - radius; }],
    [s.maxX - p.x, () => { p.x = s.maxX + radius; }],
    [p.z - s.minZ, () => { p.z = s.minZ - radius; }],
    [s.maxZ - p.z, () => { p.z = s.maxZ + radius; }],
  ];
  exits.sort((a, b) => a[0] - b[0])[0][1]();
  return true;
}

// Moves `p` by (dx, dz) and slides along anything solid. Small steps, so a slow
// frame can never carry the player through a wall.
export function moveWithCollisions(p, dx, dz, radius, solids) {
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / (radius * 0.5)));
  for (let i = 0; i < steps; i++) {
    const beforeX = p.x, beforeZ = p.z;
    p.x += dx / steps;
    p.z += dz / steps;
    let touching = true;
    for (let pass = 0; pass < 4 && touching; pass++) {
      touching = false;
      for (const s of solids) if (pushOut(p, radius, s)) touching = true;
    }
    // Wedged between two things with no room: stay where we were.
    if (touching) { p.x = beforeX; p.z = beforeZ; }
  }
}

const VIEW_MARGIN = 0.2; // keep the camera this far from walls
const OVERHANG = 1.35; // roofs and awnings stick out this far...
const OVERHANG_HEIGHT = 2.1; // ...above this height
const LOWEST_VIEW = 0.3;

export function blocksCamera(p, solids) {
  if (p.y < LOWEST_VIEW) return true;
  return solids.some((s) => {
    if (!s.blocksView) return false;
    const m = s.overhang && p.y > OVERHANG_HEIGHT ? OVERHANG : VIEW_MARGIN;
    return p.x > s.minX - m && p.x < s.maxX + m && p.z > s.minZ - m && p.z < s.maxZ + m;
  });
}

// How far the camera can go from `from` along `direction` before something is in the way.
export function clearDistance(from, direction, furthest, solids) {
  const step = 0.05;
  for (let d = step; d <= furthest; d += step) {
    const p = { x: from.x + direction.x * d, y: from.y + direction.y * d, z: from.z + direction.z * d };
    if (blocksCamera(p, solids)) return d - step;
  }
  return furthest;
}
