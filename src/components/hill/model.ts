/**
 * The hill on the front page. Makindye is a hill, and so is the programme: six terraces, one for each trimester,
 * each holding the thing students build in it. A student in the club's blue walks up the path between them.
 *
 * Everything is built from boxes, cylinders and balls into one list of coloured triangles, so it draws in two calls.
 */
type P = [number, number, number];
const TAU = Math.PI * 2;
export const STEP = TAU / 6;
const EDGE = 3.4, PATH: [number, number] = [2.62, 3.06];
/** How far round the hill the student stands from the middle of a terrace. */
export const STAND = -0.35;
const STAIRS = 5, STAIRS_FROM = 0.27;

const topOf = (terrace: number) => 0.5 + 0.5 * terrace;

/** Where the student's feet are, for an angle counted from the middle of the first terrace. */
export function feet(angle: number): P {
  const terrace = Math.min(5, Math.max(0, Math.floor(angle / STEP + 0.5)));
  const into = (angle - terrace * STEP - STAIRS_FROM) / (STEP / 2 - STAIRS_FROM);
  const up = terrace < 5 && into > 0 ? (Math.ceil(into * STAIRS) / (STAIRS + 1)) * 0.5 : 0;
  const r = (PATH[0] + PATH[1]) / 2;
  return [Math.sin(angle) * r, topOf(terrace) + up, Math.cos(angle) * r];
}
export const lookAt = (terrace: number) => 1.02 + 0.2 * topOf(terrace);

const rgb = (hex: string): P => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as P;
const C = {
  grass: rgb("#4fae5d"), lip: rgb("#3b9650"), soil: rgb("#c0573a"), deep: rgb("#8c3825"), path: rgb("#e2a27c"), stair: rgb("#efc3a4"),
  leaf: rgb("#2f8a4c"), leaf2: rgb("#66bd5c"), trunk: rgb("#7b4a30"), shade: rgb("#3f9650"),
  white: rgb("#fbfcff"), line: rgb("#c5cfdf"), grey: rgb("#97a4b8"), steel: rgb("#4d5b73"), navy: rgb("#14254a"),
  blue: rgb("#2c6fed"), sky: rgb("#a8c9ff"), gold: rgb("#f3b52f"), red: rgb("#e2604f"), green: rgb("#37b56d"), wood: rgb("#b97e4e"), skin: rgb("#7a4a2e"),
};

/** Ten numbers for each corner: place, direction faced, colour, and the terrace it belongs to. */
class Clay {
  out: number[] = [];
  constructor(private put: (p: P) => P = (p) => p, private terrace = -1) {}

  face(points: P[], color: P | P[]) {
    const w = points.map(this.put);
    const [a, b, c] = w;
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(...n) || 1;
    for (let i = 1; i < w.length - 1; i++) {
      for (const k of [0, i, i + 1]) {
        const paint = (Array.isArray(color[0]) ? (color as P[])[k] : color) as P;
        this.out.push(...w[k], n[0] / l, n[1] / l, n[2] / l, ...paint, this.terrace);
      }
    }
  }
  /** x and z are the middle, y is the underside. Lean tips it backwards. */
  box([x, y, z]: P, [w, h, d]: P, color: P, lean = 0) {
    const s = Math.sin(lean), c = Math.cos(lean);
    const at = (i: number, j: number, k: number): P => {
      const py = j * h, pz = (k - 0.5) * d;
      return [x + (i - 0.5) * w, y + py * c + pz * s, z - py * s + pz * c];
    };
    const q = (...n: [number, number, number][]) => this.face(n.map((m) => at(...m)), color);
    q([0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]);
    q([1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]);
    q([1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]);
    q([0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]);
    q([0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]);
  }
  tube([x, y, z]: P, low: number, high: number, h: number, color: P, sides = 14) {
    const ring = (r: number, py: number) => Array.from({ length: sides }, (_, i): P => [x + Math.sin((i / sides) * TAU) * r, py, z + Math.cos((i / sides) * TAU) * r]);
    const a = ring(low, y), b = ring(high, y + h);
    a.forEach((_, i) => { const j = (i + 1) % sides; this.face([a[i], a[j], b[j], b[i]], color); });
    this.face(b, color);
  }
  ball([x, y, z]: P, r: number, color: P, squash = 1, across = 8, down = 5) {
    const at = (i: number, j: number): P => {
      const v = (j / down) * Math.PI, u = (i / across) * TAU;
      return [x + Math.sin(u) * Math.sin(v) * r, y + Math.cos(v) * r * squash, z + Math.cos(u) * Math.sin(v) * r];
    };
    for (let j = 0; j < down; j++) for (let i = 0; i < across; i++) {
      const ring = [at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j)];
      this.face(j === down - 1 ? [ring[0], ring[2], ring[3]] : j === 0 ? [ring[0], ring[1], ring[3]] : ring, color);
    }
  }
  /** Flat rectangles stuck on the front of an upright board whose front is at z. */
  stick(z: number, items: [x: number, y: number, w: number, h: number, color: P][], lean = 0, foot = 0, base = z) {
    items.forEach(([x, y, w, h, color], i) => {
      const s = Math.sin(lean), c = Math.cos(lean), out = z - base + 0.006 + i * 0.0012;
      const at = (px: number, py: number): P => [px, foot + (py - foot) * c + out * s, base - (py - foot) * s + out * c];
      this.face([at(x, y), at(x + w, y), at(x + w, y + h), at(x, y + h)], color);
    });
  }
  /** A slice of a ring, from one angle to another. */
  slice(from: number, to: number, inner: number, outer: number, low: number, high: number, top: P, side: P, foot: P = side) {
    const n = Math.max(1, Math.round((to - from) / 0.13));
    const at = (r: number, k: number, y: number): P => { const a = from + ((to - from) * k) / n; return [Math.sin(a) * r, y, Math.cos(a) * r]; };
    for (let k = 0; k < n; k++) {
      this.face([at(inner, k, high), at(outer, k, high), at(outer, k + 1, high), at(inner, k + 1, high)], top);
      this.face([at(outer, k, low), at(outer, k + 1, low), at(outer, k + 1, high), at(outer, k, high)], [foot, foot, side, side]);
    }
    for (const [k, turn] of [[0, 1], [n, 0]]) {
      const wall = [at(inner, k, low), at(outer, k, low), at(outer, k, high), at(inner, k, high)];
      const paint = [foot, foot, side, side];
      this.face(turn ? wall : wall.reverse(), turn ? paint : paint.reverse());
    }
  }
}

function tree(c: Clay, x: number, y: number, z: number, size = 1) {
  c.tube([x, y, z], 0.05 * size, 0.04 * size, 0.3 * size, C.trunk, 6);
  c.ball([x, y + 0.46 * size, z], 0.25 * size, C.leaf, 0.95, 7, 4);
  c.ball([x + 0.1 * size, y + 0.64 * size, z + 0.04 * size], 0.17 * size, C.leaf2, 0.9, 7, 4);
}

/** What students build, trimester by trimester. x runs across, y up, z towards the visitor. */
const BUILT: ((c: Clay) => void)[] = [
  // 1. A website: a page in a browser window.
  (c) => {
    for (const x of [-0.55, 0.55]) c.box([x, 0, 0], [0.09, 0.3, 0.09], C.steel);
    c.box([0, 0.22, 0], [1.75, 1.2, 0.1], C.white);
    c.stick(0.05, [
      [-0.875, 1.24, 1.75, 0.18, C.line], [-0.8, 1.295, 0.07, 0.07, C.red], [-0.69, 1.295, 0.07, 0.07, C.gold], [-0.58, 1.295, 0.07, 0.07, C.green],
      [-0.4, 1.28, 1.1, 0.1, C.white], [-0.78, 0.8, 1.56, 0.36, C.blue], [-0.68, 1.01, 0.75, 0.08, C.white], [-0.68, 0.88, 0.45, 0.06, C.sky],
      [-0.78, 0.34, 0.48, 0.38, C.sky], [-0.24, 0.34, 0.48, 0.38, C.gold], [0.3, 0.34, 0.48, 0.38, C.sky],
    ]);
  },
  // 2. A web app joined to a database: a form, a wire and the store it fills.
  (c) => {
    for (const x of [-0.75, -0.15]) c.box([x, 0, 0], [0.08, 0.26, 0.08], C.steel);
    c.box([-0.45, 0.2, 0], [1.05, 1.15, 0.1], C.white);
    c.stick(0.05, [
      [-0.975, 1.2, 1.05, 0.15, C.navy], [-0.86, 1.06, 0.4, 0.05, C.grey], [-0.86, 0.9, 0.82, 0.12, C.line], [-0.86, 0.78, 0.3, 0.05, C.grey],
      [-0.86, 0.62, 0.82, 0.12, C.line], [-0.86, 0.33, 0.45, 0.17, C.blue],
    ]);
    c.box([0.2, 0.42, 0], [0.5, 0.06, 0.06], C.blue);
    [0, 0.3, 0.6].forEach((y, i) => { c.tube([0.62, y, 0], 0.35, 0.35, 0.24, [C.blue, C.sky, C.blue][i], 18); c.tube([0.62, y + 0.24, 0], 0.31, 0.31, 0.06, C.white, 18); });
  },
  // 3. A desktop app in Python: a shop's till on a computer.
  (c) => {
    c.box([-0.05, 0, -0.1], [0.62, 0.05, 0.36], C.steel);
    c.box([-0.05, 0.05, -0.14], [0.13, 0.32, 0.08], C.steel);
    c.box([-0.05, 0.3, -0.1], [1.6, 1.04, 0.1], C.steel);
    c.stick(-0.05, [
      [-0.79, 0.36, 1.48, 0.92, C.navy], [-0.72, 1.1, 0.75, 0.1, C.white], [-0.72, 0.94, 0.75, 0.08, C.sky], [-0.72, 0.8, 0.75, 0.08, C.sky], [-0.72, 0.66, 0.75, 0.08, C.sky],
      [-0.72, 0.43, 0.75, 0.13, C.grey], [0.12, 0.82, 0.5, 0.38, C.gold], [0.12, 0.43, 0.5, 0.29, C.green],
    ]);
    c.box([-0.2, 0, 0.38], [0.95, 0.05, 0.3], C.white);
    for (let row = 0; row < 3; row++) c.box([-0.2, 0.05, 0.29 + row * 0.09], [0.85, 0.012, 0.055], C.grey);
    c.box([0.58, 0, 0.38], [0.36, 0.2, 0.32], C.steel);
    c.box([0.58, 0.18, 0.34], [0.24, 0.32, 0.015], C.white, 0.15);
  },
  // 4. A mobile app, on a real phone.
  (c) => {
    const phone = (x: number, y: number, z: number, k: number, lean: number, items: [number, number, number, number, P][]) => {
      c.box([x, y, z], [0.86 * k, 1.62 * k, 0.1 * k], C.navy, lean);
      c.stick(z + 0.05 * k, items.map(([a, b, w, h, p]) => [x + a * k, y + b * k, w * k, h * k, p]), lean, y, z);
    };
    c.box([-0.22, 0, 0.02], [0.7, 0.1, 0.4], C.steel);
    phone(-0.22, 0.08, 0.02, 1, 0.1, [
      [-0.38, 0.1, 0.76, 1.42, C.white], [-0.38, 1.24, 0.76, 0.28, C.blue], [-0.3, 1.33, 0.36, 0.08, C.white],
      [-0.3, 0.82, 0.6, 0.34, C.sky], [-0.3, 0.6, 0.28, 0.16, C.gold], [0.02, 0.6, 0.28, 0.16, C.green], [-0.3, 0.38, 0.6, 0.14, C.line],
      [-0.38, 0.1, 0.76, 0.17, C.line], [-0.05, 0.13, 0.1, 0.1, C.blue],
    ]);
    c.box([0.58, 0, 0.2], [0.4, 0.07, 0.26], C.steel);
    phone(0.58, 0.06, 0.2, 0.56, 0.1, [[-0.38, 0.1, 0.76, 1.42, C.sky], [-0.28, 1.1, 0.56, 0.28, C.white], [-0.28, 0.7, 0.56, 0.28, C.white], [-0.28, 0.3, 0.56, 0.28, C.blue]]);
  },
  // 5. Computers put together and joined in a network.
  (c) => {
    [[-0.68, 0], [0, -0.32], [0.68, 0]].forEach(([x, z], i) => {
      c.box([x, 0, z], [0.44, 0.98, 0.5], i === 1 ? C.navy : C.steel);
      c.stick(z + 0.25, [[x - 0.15, 0.78, 0.3, 0.07, C.line], [x - 0.15, 0.64, 0.3, 0.07, C.line], [x - 0.15, 0.14, 0.3, 0.28, C.grey], [x + 0.08, 0.5, 0.07, 0.07, C.green], [x - 0.15, 0.5, 0.12, 0.05, C.gold]]);
    });
    c.box([0, 0, 0.5], [0.7, 0.13, 0.3], C.white);
    c.stick(0.65, [[-0.28, 0.045, 0.06, 0.05, C.green], [-0.16, 0.045, 0.06, 0.05, C.green], [-0.04, 0.045, 0.06, 0.05, C.green]]);
    for (const x of [-0.28, 0.28]) c.box([x, 0.13, 0.42], [0.04, 0.42, 0.04], C.steel);
    for (const x of [-0.52, 0.52]) c.box([x, 0.005, 0.5], [0.42, 0.045, 0.05], C.blue);
    for (const x of [-0.71, 0.71]) c.box([x, 0.005, 0.38], [0.05, 0.045, 0.28], C.blue);
    c.box([0, 0.005, 0.13], [0.05, 0.045, 0.5], C.blue);
  },
  // 6. Demo day: an AI app shown on a stage, with the flag at the top of the climb.
  (c) => {
    c.box([0, 0, -0.05], [1.95, 0.15, 1.0], C.wood);
    for (const x of [-0.66, 0.66]) c.box([x, 0.15, -0.35], [0.07, 0.3, 0.07], C.steel);
    c.box([0, 0.4, -0.35], [1.6, 0.98, 0.08], C.navy);
    c.stick(-0.31, [
      [-0.68, 1.0, 0.8, 0.24, C.white], [-0.6, 0.93, 0.1, 0.08, C.white], [-0.6, 1.13, 0.6, 0.04, C.grey], [-0.6, 1.06, 0.4, 0.04, C.grey],
      [-0.2, 0.6, 0.88, 0.26, C.blue], [0.5, 0.53, 0.1, 0.08, C.blue], [-0.12, 0.75, 0.7, 0.04, C.white], [-0.12, 0.67, 0.5, 0.04, C.white],
    ]);
    c.box([-0.68, 0.15, 0.15], [0.26, 0.42, 0.2], C.gold);
    c.tube([1.02, 0, -0.3], 0.035, 0.03, 1.8, C.white, 8);
    c.face([[1.05, 1.76, -0.3], [1.05, 1.32, -0.3], [1.72, 1.54, -0.3]], C.gold);
    c.face([[1.05, 1.32, -0.31], [1.05, 1.76, -0.31], [1.72, 1.54, -0.31]], C.gold);
  },
];

export function buildHill() {
  const land = new Clay();
  land.slice(0, TAU, 0, 4.15, -0.28, 0, C.leaf2, C.soil, C.deep);
  [[0.35, 3.8], [1.75, 3.75], [2.6, 3.8], [3.5, 3.75], [4.45, 3.8], [5.5, 3.78]].forEach(([a, r], i) => tree(land, Math.sin(a) * r, 0, Math.cos(a) * r, 0.8 + (i % 3) * 0.18));
  const out = land.out;

  BUILT.forEach((build, i) => {
    const mid = i * STEP, y = topOf(i), a = mid - STEP / 2, b = mid + STEP / 2;
    const ground = new Clay(undefined, i);
    ground.slice(a, b, 0, EDGE, 0, y - 0.1, C.grass, C.soil, C.deep);
    ground.slice(a, b, 0, EDGE + 0.05, y - 0.13, y, C.grass, C.lip);
    ground.slice(a, i < 5 ? b : mid + 0.3, PATH[0], PATH[1], y - 0.01, y + 0.012, C.path, C.path);
    if (i < 5) for (let s = 0; s < STAIRS; s++) {
      const wide = (STEP / 2 - STAIRS_FROM) / STAIRS;
      ground.slice(mid + STAIRS_FROM + s * wide, b, PATH[0], PATH[1], y, y + ((s + 1) / (STAIRS + 1)) * 0.5, C.stair, C.path);
    }
    out.push(...ground.out);

    const s = Math.sin(mid), c = Math.cos(mid), far = 1.72;
    const spot = new Clay(([px, py, pz]) => [s * (far + pz) + c * px, y + py, c * (far + pz) - s * px], i);
    spot.face([[-0.95, 0.008, 0.42], [1.05, 0.008, 0.42], [1.05, 0.008, -0.5], [-0.95, 0.008, -0.5]], C.shade);
    build(spot);
    tree(spot, i % 2 ? -0.5 : 0.45, 0, -1.0, 0.85);
    out.push(...spot.out);
  });

  const student = new Clay();
  student.box([-0.075, 0, 0], [0.1, 0.24, 0.12], C.navy);
  student.box([0.075, 0, 0], [0.1, 0.24, 0.12], C.navy);
  student.tube([0, 0.22, 0], 0.17, 0.13, 0.32, C.blue, 10);
  student.box([-0.2, 0.26, 0.02], [0.075, 0.26, 0.09], C.blue);
  student.box([0.2, 0.26, 0.02], [0.075, 0.26, 0.09], C.blue);
  student.box([0, 0.27, -0.17], [0.24, 0.26, 0.12], C.gold);
  student.ball([0, 0.68, 0], 0.15, C.skin, 1.05, 10, 7);
  student.ball([0, 0.74, -0.02], 0.15, rgb("#1d1412"), 0.75, 10, 7);

  return { points: new Float32Array([...out, ...student.out]), hill: out.length / 10, student: student.out.length / 10 };
}
