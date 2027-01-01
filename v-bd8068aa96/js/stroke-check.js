// Checks one drawn stroke: its order, direction and rough shape. Pure numbers, no page code.
// Points are [x, y] on the same 109 by 109 square as strokes.js. Tested by tools/check_writing.mjs.
// It is strict about order and direction, and forgiving about size, place and wobble.
const SAMPLES = 32; // points compared along each stroke
const CURVE_STEPS = 12;

// Following a guide, or writing from memory. In units of the 109 square, and how much nearer another stroke must be to mean "wrong order".
const LIMITS = {
  trace: { place: 17, shape: 13, nearer: 6 },
  memory: { place: 30, shape: 14, nearer: 10 },
};
const LONGEST = 1.75, SHORTEST = 0.5; // drawn length compared with the real one
const JOINED = 2.5; // how much nearer two strokes in one must be than one stroke
const SAME_WAY = 0.55; // how well the directions along the way agree, 1 is perfectly

const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const lengthOf = (points) => points.reduce((sum, p, i) => (i ? sum + gap(p, points[i - 1]) : 0), 0);

// The points along an SVG path that uses M, C and S.
export function follow(d) {
  const points = [];
  let x = 0, y = 0, bend = null;
  for (const [, letter, rest] of d.matchAll(/([a-z])([^a-z]*)/gi)) {
    const n = (rest.match(/-?(?:\d+\.?\d*|\.\d+)/g) ?? []).map(Number), base = letter === letter.toLowerCase();
    const at = (i) => [n[i] + (base ? x : 0), n[i + 1] + (base ? y : 0)];
    const kind = letter.toUpperCase();
    if (kind === 'M') { [x, y] = at(0); points.push([x, y]); continue; }
    if (kind !== 'C' && kind !== 'S') throw new Error(`Cannot read ${letter} in a stroke`);
    for (let i = 0; i < n.length; i += kind === 'C' ? 6 : 4) {
      const a = kind === 'C' ? at(i) : bend ? [2 * x - bend[0], 2 * y - bend[1]] : [x, y];
      const b = at(kind === 'C' ? i + 2 : i), end = at(kind === 'C' ? i + 4 : i + 2);
      for (let step = 1; step <= CURVE_STEPS; step++) {
        const t = step / CURVE_STEPS, u = 1 - t;
        points.push([0, 1].map((k) => u ** 3 * [x, y][k] + 3 * u * u * t * a[k] + 3 * u * t * t * b[k] + t ** 3 * end[k]));
      }
      bend = b;
      [x, y] = end;
    }
  }
  return points;
}

// The same line as evenly spaced points.
export function even(points, count = SAMPLES) {
  const total = lengthOf(points), out = [points[0]];
  if (!total) return Array.from({ length: count }, () => points[0]);
  let walked = 0, i = 1;
  for (let k = 1; k < count - 1; k++) {
    const want = (total * k) / (count - 1);
    while (i < points.length - 1 && walked + gap(points[i - 1], points[i]) < want) { walked += gap(points[i - 1], points[i]); i++; }
    const part = gap(points[i - 1], points[i]), t = part ? Math.min(1, (want - walked) / part) : 0;
    out.push([0, 1].map((c) => points[i - 1][c] + (points[i][c] - points[i - 1][c]) * t));
  }
  return [...out, points.at(-1)];
}

const ways = (points) => points.map((_, i) => {
  const a = points[Math.max(0, i - 3)], b = points[Math.min(points.length - 1, i + 3)], l = gap(a, b) || 1;
  return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
});

// Walks along both lines together, letting one wait for the other. Gives how far apart they are on average,
// and how well their directions agree.
function compare(a, b) {
  const n = a.length, m = b.length, cost = [], from = [];
  for (let i = 0; i < n; i++) {
    cost.push([]); from.push([]);
    for (let j = 0; j < m; j++) {
      const before = [[i - 1, j - 1], [i - 1, j], [i, j - 1]].filter(([p, q]) => p >= 0 && q >= 0);
      const best = before.reduce((x, y) => (cost[y[0]][y[1]] < (x ? cost[x[0]][x[1]] : Infinity) ? y : x), null);
      cost[i][j] = gap(a[i], b[j]) + (best ? cost[best[0]][best[1]] : 0);
      from[i][j] = best;
    }
  }
  const wayA = ways(a), wayB = ways(b);
  let steps = 0, agree = 0;
  for (let at = [n - 1, m - 1]; at; at = from[at[0]][at[1]]) {
    steps++;
    agree += wayA[at[0]][0] * wayB[at[1]][0] + wayA[at[0]][1] * wayB[at[1]][1];
  }
  return { apart: cost[n - 1][m - 1] / steps, agree: agree / steps };
}

const middle = (points) => [0, 1].map((k) => points.reduce((sum, p) => sum + p[k], 0) / points.length);
const size = (points) => { const m = middle(points); return Math.sqrt(points.reduce((sum, p) => sum + gap(p, m) ** 2, 0) / points.length); };

// Moves and resizes a drawing onto the real stroke, within reason, so only the shape is left to compare.
function fitOnto(drawn, real) {
  const from = middle(drawn), to = middle(real);
  const scale = Math.max(0.65, Math.min(1.6, size(real) / (size(drawn) || 1)));
  return drawn.map((p) => [0, 1].map((k) => to[k] + (p[k] - from[k]) * scale));
}

const known = new Map(); // paths already worked out
const pathOf = (d) => { if (!known.has(d)) known.set(d, follow(d)); return known.get(d); };

function look(drawn, drawnLength, real, limits) {
  const points = even(real), realLength = lengthOf(real), longer = drawnLength / realLength;
  if (longer <= SHORTEST || longer >= LONGEST) return { place: Infinity, looksRight: false, fits: false };
  const place = compare(drawn, points).apart, shape = compare(fitOnto(drawn, points), points);
  const looksRight = shape.apart < Math.min(limits.shape, realLength * 0.2) && shape.agree > SAME_WAY;
  return { place, looksRight, fits: looksRight && place < limits.place };
}

// `drawn` is what the player drew, `strokes` the letter's paths, `index` the stroke that comes next.
// Gives { ok: true }, or { ok: false, problem, other }: dot, direction, order, joined, place or shape.
export function judge(drawn, strokes, index, mode = 'trace') {
  const limits = LIMITS[mode], length = lengthOf(drawn);
  if (length < 5) return { ok: false, problem: 'dot' };
  const real = strokes.map(pathOf), line = even(drawn), back = [...line].reverse();
  const forward = real.map((r) => look(line, length, r, limits)), wanted = forward[index];
  const nearest = Math.min(...forward.filter((f) => f.fits).map((f) => f.place));

  // Two or more strokes drawn without lifting the finger.
  for (let last = index + 1; last < real.length; last++) {
    const run = look(line, length, real.slice(index, last + 1).flat(), limits);
    if (run.fits && run.place + JOINED < nearest) return { ok: false, problem: 'joined', other: last };
  }
  // Does it sit clearly on another stroke of this letter?
  const others = forward.map((f, i) => ({ ...f, i })).filter((f) => f.i !== index && f.fits && f.place + limits.nearer < wanted.place);
  if (others.length) return { ok: false, problem: 'order', other: others.reduce((a, b) => (b.place < a.place ? b : a)).i };
  if (wanted.fits) return { ok: true };

  const turned = real.map((r) => look(back, length, r, limits));
  if (turned[index].fits) return { ok: false, problem: 'direction' };
  const elsewhere = turned.findIndex((t, i) => i !== index && t.fits && t.place < limits.place / 2);
  if (elsewhere >= 0) return { ok: false, problem: 'order', other: elsewhere };
  return { ok: false, problem: wanted.looksRight ? 'place' : 'shape' };
}

// What to tell the player.
export function strokeNote({ problem, other }, index, count) {
  const number = index + 1;
  const which = count === 1 ? 'the line' : `stroke ${number}`;
  switch (problem) {
    case 'dot': return `That was very short. Draw ${which} from start to end.`;
    case 'direction': return `Right line, other way round. Start ${which} from its other end.`;
    case 'order': return other < index ? `Stroke ${other + 1} is already there. Now draw stroke ${number}.` : `That is stroke ${other + 1}. Stroke ${number} comes first.`;
    case 'joined': return 'Those are separate strokes. Lift your finger or the mouse button after each one.';
    case 'place': return `Good shape, but ${which} goes somewhere else in the square.`;
    default: return `Not quite. Try ${which} again, slowly.`;
  }
}
