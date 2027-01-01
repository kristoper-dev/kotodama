// The map: where everything stands, in metres. Pure data, no drawing.
// Both the 3D models and the collisions are made from this, so they always agree.
//
// Directions: -z is north (towards the shrine), +z is south (the railway crossing).
//             -x is the left side of the street when facing the shrine, +x the right.

export const STREET = { halfWidth: 5, roadHalfWidth: 3, south: 27, north: -22 };
export const SHRINE = { halfWidth: 10, south: -22, north: -40 };
export const START = { x: 0.6, z: 22, yaw: 0 }; // yaw 0 looks north

// `from` is the south end of the building and `to` the north end, along the street.
export const BUILDINGS = [
  { id: 'house-a', kind: 'house', side: 'left', from: 27, to: 18, depth: 8, height: 5.6, style: 0 },
  { id: 'cafe', kind: 'cafe', side: 'left', from: 17, to: 7, depth: 8, height: 5.8 },
  { id: 'house-b', kind: 'house', side: 'left', from: 6, to: -2, depth: 8, height: 6.2, style: 1 },
  { id: 'house-c', kind: 'house', side: 'left', from: -3, to: -11, depth: 8, height: 5.2, style: 2 },
  { id: 'house-d', kind: 'house', side: 'left', from: -12, to: -22, depth: 8, height: 5.8, style: 3 },
  { id: 'house-e', kind: 'house', side: 'right', from: 27, to: 17, depth: 8, height: 6.0, style: 2 },
  { id: 'house-f', kind: 'house', side: 'right', from: 16, to: 8, depth: 8, height: 5.4, style: 3 },
  { id: 'store', kind: 'store', side: 'right', from: 7, to: -6, depth: 9, height: 4.2 },
  { id: 'house-g', kind: 'house', side: 'right', from: -7, to: -14, depth: 8, height: 6.2, style: 0 },
  { id: 'house-h', kind: 'house', side: 'right', from: -15, to: -22, depth: 8, height: 5.4, style: 1 },
];

// Low walls that close the gaps between buildings.
export const GAPS = [
  { side: 'left', from: 18, to: 17 }, { side: 'left', from: 7, to: 6 },
  { side: 'left', from: -2, to: -3 }, { side: 'left', from: -11, to: -12 },
  { side: 'right', from: 17, to: 16 }, { side: 'right', from: 8, to: 7 },
  { side: 'right', from: -6, to: -7 }, { side: 'right', from: -14, to: -15 },
];

// Smaller things that block the player. `r` is a radius; `w` and `d` are x and z sizes.
export const PROPS = [
  { kind: 'pole', x: -3.35, z: 17.5, r: 0.16 },
  { kind: 'pole', x: 3.35, z: 7.6, r: 0.16 },
  { kind: 'pole', x: -3.35, z: -2.5, r: 0.16 },
  { kind: 'pole', x: 3.35, z: -14.5, r: 0.16 },
  { kind: 'vending', x: 4.55, z: 9.6, w: 0.8, d: 1.1, color: 0xd9483b },
  { kind: 'vending', x: 4.55, z: 10.9, w: 0.8, d: 1.1, color: 0x3f7fc4 },
  { kind: 'planter', x: -4.6, z: 8.0, w: 0.6, d: 1.3 },
  { kind: 'planter', x: -4.6, z: 15.9, w: 0.6, d: 1.3 },
  { kind: 'planter', x: 4.6, z: -9.0, w: 0.6, d: 1.3 },
  { kind: 'writingBoard', x: -4.55, z: 0.5, w: 0.5, d: 2.3 },
  { kind: 'menuBoard', x: -4.2, z: 13.3, w: 0.5, d: 0.7 },
  { kind: 'bicycle', x: 4.45, z: 19.6, w: 0.7, d: 1.7 },
  { kind: 'toriiPost', x: -2.7, z: -23.6, r: 0.3 },
  { kind: 'toriiPost', x: 2.7, z: -23.6, r: 0.3 },
  { kind: 'stoneLantern', x: -2.4, z: -28, r: 0.42 },
  { kind: 'stoneLantern', x: 2.4, z: -28, r: 0.42 },
  { kind: 'offeringBox', x: 0, z: -32.2, w: 1.7, d: 0.8 },
  { kind: 'shrineHall', x: 0, z: -35.8, w: 7.4, d: 5.6 },
  { kind: 'washBasin', x: 6.6, z: -26.6, w: 2.2, d: 1.3 },
  { kind: 'kanjiStand', x: -5.9, z: -31.4, w: 3.0, d: 1.1 },
  { kind: 'cherry', x: -6.6, z: -27.4, r: 0.4 },
  { kind: 'pine', x: 7.6, z: -33.4, r: 0.4 },
  { kind: 'pine', x: -7.8, z: -36.4, r: 0.4 },
];

// Places with something to do by hand. `reach` is how near the player must be, in metres.
const spot = (kind, reach) => ({ ...PROPS.find((p) => p.kind === kind), reach });
export const SPOTS = { write: spot('writingBoard', 2.5), build: spot('kanjiStand', 3.1) };

// Where the three characters stand. How each one looks is in world/people.js, their voices are in voices.js,
// and what they talk about is in quests.js.
// `yaw` is the way they face: 0 is north, a quarter turn (Math.PI / 2) is west.
export const CHARACTERS = [
  { id: 'cafe-person', place: 'cafe', x: -4.05, z: 10.4, yaw: -Math.PI * 0.62, r: 0.32 },
  { id: 'store-person', place: 'store', x: 4.1, z: -1.9, yaw: Math.PI * 0.62, r: 0.32 },
  { id: 'shrine-person', place: 'shrine', x: 2.7, z: -30.4, yaw: Math.PI * 0.9, r: 0.32 },
];
