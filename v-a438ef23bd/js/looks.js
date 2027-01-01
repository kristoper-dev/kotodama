// Every colour of every look, in one place. Pure data, no drawing.
// To make a new look (a season, another place), add a column here. Nothing else has to know.
//
//   evening  the first look of the game ("old")
//   print    a calm Japanese woodblock print, after the evening landscapes of shin-hanga ("new")

export const DEFAULT_LOOK = 'evening';

// The inks. The 3D models name a colour by its value in the evening look, listed on the right.
// The print uses few inks, as a printer would, so several evening colours share one.
const INKS = [
  // name            print      the evening colours it stands for
  ['night',          0x2a3550, [0x25232e, 0x2d2a36, 0x2b2733, 0x33293a, 0x2a2530, 0x352d4a, 0x120c24, 0x3a2530, 0x3a3850]],
  ['line',           0x2b3a5c, [0x2c2a40, 0x40384f]],
  ['hair',           0x2b3049, [0x2b2030]],
  ['brown hair',     0x5b4038, [0x4a3024, 0x6b4426]],
  ['skin',           0xefd2b2, [0xe9b48f]],
  ['lips',           0xa8453a, [0xa8544a, 0x5b2028]],

  ['road',           0x66798f, [0x4d4d62]],
  ['road dark',      0x55677f, [0x3b3b4e, 0x6a6470]],
  ['pavement',       0x8e98a0, [0x77738a]],
  ['pavement line',  0x76838f, [0x625e76]],
  ['kerb',           0xa9adaa, [0x9a96a8, 0x8c8593]],
  ['road paint',     0xc4c4b8, [0xb9b6c8]],
  ['land',           0x4c6272, [0x3c4250]],
  ['gravel',         0x9a9c98, [0x7e7888]],
  ['path',           0xb2afa4, [0x9a95a6, 0xa7a1b0]],
  ['stone',          0x8795a0, [0x8f8b9c, 0x918da0, 0x85819a, 0x7d7887, 0x77707f]],
  ['light stone',    0xa3abab, [0x9d98a9, 0xcfcad2]],
  ['dark stone',     0x4f617a, [0x6d6a80, 0x6f6976, 0x474660, 0x4b4860, 0x6d6280, 0x5d526e]],
  ['metal',          0x6c7c8e, [0x767283, 0x5b586a, 0x8b8798, 0x4d5a66, 0x55616c, 0x66707c, 0x36454f]],
  ['pale metal',     0xb3bcbd, [0xb4b7c6, 0xb9bfca, 0x9fb0b6, 0xb9c8cc]],

  ['dark wood',      0x4a4752, [0x3a2521, 0x4a2a20, 0x4a2a22, 0x523730, 0x3c3a4c, 0x453f3a, 0x4a3a34]],
  ['wood',           0x7d6054, [0x7a4a35, 0x5c382b, 0x54423f, 0x5a4238, 0x5c4038, 0x55383c, 0x6a3c28, 0x8a6a42, 0x5a2f2a]],
  ['light wood',     0xa98461, [0x94603f, 0xa56f48, 0xb0703f, 0x9a6238, 0x8a5534, 0xb08a5a]],
  ['pale wood',      0xd3b58a, [0xc9a474, 0xd9b070, 0xe2b47c, 0xd9c48f]],

  ['sand wall',      0xb5a68c, [0xb9a795, 0x8a5a24]],
  ['blue wall',      0x8399a8, [0x8c97ab]],
  ['clay wall',      0xbf9a80, [0xc2917a, 0xa9674c]],
  ['green wall',     0x94a08c, [0x9ba58f]],
  ['white wall',     0xd6cfbd, [0xd8cbb8, 0xcfd6dc]],
  ['far wall',       0x6f8296, [0x6d6580, 0x7c6b7c, 0x5f6482]],
  ['roof',           0x3a516e, [0x3d4866, 0x36425c, 0x3a4560, 0x3b4262, 0x3f5a62]],
  ['warm roof',      0x4b5068, [0x57404f, 0x4d4258, 0x4b3f58]],
  ['ridge',          0x52688a, [0x3d4866 + 0x0c0c0c, 0x57404f + 0x0c0c0c, 0x36425c + 0x0c0c0c, 0x4d4258 + 0x0c0c0c]],
  ['dark window',    0x3d5674, [0x39405f]],

  ['vermilion',      0xbc5140, [0xc8432f, 0xc23b2c, 0xc7473a, 0xc4513a, 0xd9483b, 0xd8483c, 0xe8584a, 0xe86a5a, 0xc7573f, 0xd8323a, 0xff5a48]],
  ['deep red',       0x92463f, [0x8c4a3c, 0x9c4a35, 0x9c3f38, 0xb5473a, 0xb2453a, 0x8f2c28, 0x7a2f2a, 0x7a3b26, 0x6b2f1f, 0x5b2a30]],
  ['terracotta',     0xa46a52, [0xa65f42, 0x9a5f22]],
  ['ochre',          0xd2a552, [0xf0bf3a, 0xe2b53a, 0xe3c14c, 0xf2b63c, 0xf3b93f, 0xf3c234, 0xf3c65a, 0xd9a93f, 0xd0a24a, 0xd9a441, 0xd9b35f, 0xe8c46a, 0xe8c06a, 0xf3d06a]],
  ['dark ochre',     0xa4783f, [0xd9923a, 0xa87f1c, 0xc4762c]],
  ['orange',         0xcf8655, [0xe07b2f, 0xf08a5a]],

  ['lamplight',      0xf6d596, [0xffcf7d, 0xffdc9c, 0xffc877, 0xffd97a, 0xffcb7a, 0xffd98f, 0xffe9a0, 0xffe79a, 0xfff0c4, 0xfff3cf, 0xffd894]],
  ['deep lamplight', 0xeeb872, [0xffbf6a, 0xffc46a, 0xf0a95c, 0xf3b56b]],
  ['paper lantern',  0xe59a72, [0xff8a5c]],
  ['warm room',      0xdfab72, [0xe09a57, 0xc77f49]],
  ['warm room dark', 0x9a7056, [0x8a5232, 0x7d4a30]],
  ['cool room',      0xe6e3cd, [0xdfeef0, 0xe8f4f4, 0xf4fbff, 0xffffff, 0xeaf6ff]],
  ['cool floor',     0xbcc4ba, [0xc6d3d6]],
  ['cream',          0xefe2c6, [0xf4f0e8, 0xf4f1ea, 0xf5f1ea, 0xfaf6ee, 0xfaf7ef, 0xfdfaf0, 0xfff6ee, 0xfff3e0, 0xf7fbff, 0xf4f1e6, 0xf6f0de, 0xfaf0dc, 0xf2ead8, 0xf1e2c6, 0xfff1d0, 0xf6ead2, 0xffdf9e, 0xf6d68a, 0xfff0d0, 0xeaffff]],
  ['straw',          0xe0cda4, [0xe9dcc0, 0xe8dcc0, 0xf0dfc0, 0xf4e6c8, 0xe2d3b6, 0xf6dc9a, 0xf3dfb0, 0xffc9a8]],

  ['indigo',         0x35608c, [0x35507e, 0x3f6fb5, 0x3f78c9, 0x3f7fc4, 0x4a74c9, 0x274c86]],
  ['sky blue',       0x6f9cac, [0x4a8fa8, 0x6fa8bd, 0x7fa3b4, 0x8fb0c4, 0x8fd0ee, 0xcfe6f2]],
  ['teal',           0x4a8482, [0x2f8f88, 0x23877f, 0x3f9a8f, 0x5f8a86, 0x23706b, 0x1d6f69, 0x4a6f6b, 0x3c5a5c]],
  ['ink green',      0x34504e, [0x2c3a36, 0x24352b]],
  ['pine',           0x41685f, [0x2f5a50, 0x35645a]],
  ['leaf',           0x6b8a66, [0x4c7a55, 0x3f6150, 0x3f6d5c, 0x558058]],
  ['light leaf',     0x8ea36d, [0x5f8a50, 0x5f8a4e, 0x7fb35a, 0x8fbf5a, 0x9fbf4a]],
  ['far trees',      0x3f5d74, [0x34506a, 0x2f4a5c, 0x3b4f6e]],
  ['coffee',         0x5a4038, [0x4a2a1c]],
  ['blossom',        0xecc3c0, [0xf2b3c2, 0xf7c9d0, 0xf7bccb]],
  ['deep blossom',   0xdba8aa, [0xe89db4, 0xf0a0a8, 0xe5828c, 0xd66a9a]],
  ['far hills',      0x8d8fa6, [0x75597f]],
  ['near hills',     0x5f7390, [0x4f4a70]],
];

// What surrounds the models: sky, air, light, and the inks of the outlines and the paper.
export const LOOKS = {
  evening: {
    haze: { color: 0x9a6f8c, near: 30, far: 150 }, // distant things fade into this
    // [height, colour], from straight down (-1) to straight up (1). `lean` warms the sky behind the shrine.
    sky: [[-1, 0xe08a72], [0.0, 0xf0a077], [0.1, 0xd8808a], [0.26, 0x8d6296], [0.5, 0x4b4a86], [1, 0x252a5c]],
    lean: 0.07,
    stars: { color: 0xfff2d8, opacity: 0.75 },
    moon: 0xfff0cf,
    clouds: [0xf5b08f, 0xf9c39a, 0xd98d9d, 0xf3a98c, 0x8c6fa0, 0x9a78a6],
    light: { above: 0xb9aee8, below: 0x6a5468, evening: 0xc3c8ff, sunset: 0xff9a68, cafe: 0xffb765, store: 0xdff6ff, shrine: 0xffa95c },
    glow: { lamp: 0xffd592, lampPool: 0xffc078, lantern: 0xffb35c, lanternPool: 0xffa850, vending: 0xbfe4ff, strength: 1 },
  },
  print: {
    haze: { color: 0xb3b0b0, near: 16, far: 130 },
    sky: [[-1, 0xe9bd98], [0.0, 0xf1cda4], [0.1, 0xe9c3a6], [0.24, 0xb9b6b4], [0.46, 0x6f93a8], [0.95, 0x2d5378]],
    lean: 0.1,
    stars: { color: 0xf6ead0, opacity: 0.5 },
    moon: 0xfbeecb,
    clouds: [0xf0cfb0, 0xdba893, 0x8c93a6],
    mountains: { far: 0x8fa0b2, near: 0x54708c, mist: 0xe3c4a8 },
    glow: { lamp: 0xf6cf8e, lampPool: 0xf0b56e, lantern: 0xf2b06a, lanternPool: 0xeeaa62, vending: 0xe6e0c4, strength: 0.7 },
    // How the inks are laid on. `shade` and `lit` colour the sides away from and towards the sky's light,
    // and `dusk` deepens walls towards their top, like the faded edge a printer wipes on the block.
    shade: 0x8ea3cb, lit: 0xfff2dc, dusk: 0x6f8dbb,
    // Warm light spilling from the café, the store and the shrine: [colour, x, y, z, reach in metres, strength]
    lamps: [[0xffc074, -3.4, 1.6, 12, 8.5, 0.85], [0xffe0a8, 3.4, 1.6, 0.5, 9.5, 0.7], [0xffb469, 0, 1.6, -31, 9, 0.8]],
    line: 0x22335a,
    paper: 0xf3e6cb,
  },
};

const BY_EVENING = new Map();
for (const [, print, stands] of INKS) for (const evening of stands) BY_EVENING.set(evening, print);

const apart = (a, b) => [16, 8, 0].reduce((sum, bit) => sum + ((a >> bit & 255) - (b >> bit & 255)) ** 2, 0);

// Whether a colour has its own ink. Used by tools/check_looks.mjs.
export const isListed = (hex) => BY_EVENING.has(hex);

// The colour to use in a look for a colour named by its evening value. One that is not listed gets the nearest ink.
const nearest = new Map();
export function inkFor(look, hex) {
  if (look === 'evening') return hex;
  if (BY_EVENING.has(hex)) return BY_EVENING.get(hex);
  if (!nearest.has(hex)) nearest.set(hex, BY_EVENING.get([...BY_EVENING.keys()].reduce((best, key) => (apart(key, hex) < apart(best, hex) ? key : best))));
  return nearest.get(hex);
}
