/**
 * The three project objects, built from points and lines (no models, no textures).
 *
 * How it works, in plain English:
 * - Each object fits in a box from -1 to 1, so the scene can place and size it over any
 *   empty spot on the page. The scene moves, scales and (when the visitor drags it)
 *   rotates the outer `group`; the object animates its own `inner` group.
 * - Mizan has three designs it can switch between: 15 rising trend lines (rates spread
 *   across the 0.24 to 0.49 °C per decade range in CONTENT.md, order illustrative), the
 *   step-vs-trend check (one illustrative record with a straight line in front and two levels
 *   jumping at 2001 behind), and a 20 x 20 grid of tests where 5% light up (a fair test's false alarms).
 *   Hovering its project row straightens the trend lines.
 * - The eye is a ball of points lit from the upper left (a fixed light, so the shading moves as
 *   it turns), with a darker ring round the iris, faint veins coming in from the sides and a
 *   hidden ball in the page colour behind the shell. The iris on its front is made of dots too:
 *   wavy radial fibres, a crisp pupil edge, a zigzag collarette, faint furrows and a dark rim,
 *   laid out again whenever the pupil widens or narrows (about ±30%). Two small reflections sit
 *   on top. The scene sets where it looks; the eye's shape never changes.
 * - Beyond the Streak has three designs: two bars (users +23%, bookings +8%), a stacked
 *   column of the three plan parts ($81M, $16M, $23M), and two lines that drift apart
 *   (+23% vs +8%). Hovering its row raises the bars.
 * - VeriSight AI (computers only) has three designs: a chest X-ray as a 3D ribcage (each rib an
 *   arc that curves round from the spine, with faint lungs inside and one small bright patch
 *   of suspected evidence), the model's 32 x 32 evidence map as a grid lifted where the
 *   evidence is strongest, and the recovery network's 520-64-32-10 layers as blocks of dots
 *   (one dot per unit). Hovering its row makes the ribcage take a breath.
 * - `setOpacity` lets the scene fade an object when it sits over text.
 * - Themes: every colour is written for the default dark page. `setSceneTheme('light')` remaps
 *   each one by its brightness, from the dark page's background-to-text range onto the light
 *   page's, so bright points become dark ink and faint points stay faint, and the hidden ball
 *   behind the eye becomes the light background. `setSceneTheme('frost')` keeps the dark page
 *   and cools every colour slightly toward ice blue. The iris texture keeps its own colours.
 */

import {
  CircleGeometry,
  Quaternion,
  SphereGeometry,
  Vector3,
  BufferAttribute,
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Group,
  LineBasicMaterial,
  LineSegments,
  Material,
  Points,
  Mesh,
  MeshBasicMaterial,
  PointsMaterial,
} from 'three';

export interface SceneObject {
  group: Group;
  designCount: number;
  showDesign(index: number): void;
  setOpacity(opacity: number): void;
  update(dt: number, time: number, hovered: boolean): void;
}

export interface EyeObject extends SceneObject {
  /** Where the eye should look: yaw and pitch in radians. */
  look(yaw: number, pitch: number): void;
  /** Hold the pupil at `size` (1 = normal) for `seconds`. */
  pupilFor(size: number, seconds: number): void;
}

/* ---------- theme ---------- */
const DARK_BG = new Color('#0B0D12');
const DARK_TEXT = new Color('#E8E6E1');
const LIGHT_BG = new Color('#F4F2ED'); // updated to the page's actual light background
const LIGHT_TEXT = new Color('#16181D');
const lum = (c: Color): number => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
export type SceneTheme = 'default' | 'light' | 'frost';
let sceneTheme: SceneTheme = 'default';
const themed: ((theme: SceneTheme) => void)[] = [];
const FROST_TINT = new Color(0.9, 0.97, 1.08); // per-channel multiplier toward ice blue

/** `c` as it should look on the current page. */
function themedColor(c: Color, theme: SceneTheme, out = new Color()): Color {
  if (theme === 'frost') {
    if (c.equals(DARK_BG)) return out.copy(c); // the hidden ball stays the page colour
    out.copy(c).multiply(FROST_TINT);
    return out.setRGB(Math.min(1, out.r), Math.min(1, out.g), Math.min(1, out.b));
  }
  if (theme !== 'light') return out.copy(c);
  const t = Math.min(1, Math.max(0, (lum(c) - lum(DARK_BG)) / (lum(DARK_TEXT) - lum(DARK_BG))));
  return out.copy(LIGHT_BG).lerp(LIGHT_TEXT, t);
}

/** Run `apply` now and again whenever the page changes theme. */
function onTheme(apply: (theme: SceneTheme) => void): void {
  themed.push(apply);
  apply(sceneTheme);
}

/** Switch every object built so far (and every later one) to a theme. */
export function setSceneTheme(theme: SceneTheme, lightBg?: string): void {
  let bgChanged = false;
  if (theme === 'light' && lightBg) {
    const next = new Color(lightBg);
    bgChanged = !next.equals(LIGHT_BG);
    LIGHT_BG.copy(next);
  }
  if (theme === sceneTheme && !bgChanged) return;
  sceneTheme = theme;
  for (const apply of themed) apply(theme);
}

const TEXT = new Color('#E8E6E1');
const LIGHT = new Color('#B5B3AD');
const MID = new Color('#9A9890');
const DIM = new Color('#3D4350');

function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

class Builder {
  positions: number[] = [];
  colors: number[] = [];
  edges: number[] = [];
  point(x: number, y: number, z: number, c: Color): void {
    this.positions.push(x, y, z);
    this.colors.push(c.r, c.g, c.b);
  }
  edge(...xyz: number[]): void {
    this.edges.push(...xyz);
  }
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): void {
    const X = [x0, x1];
    const Y = [y0, y1];
    const Z = [z0, z1];
    for (let a = 0; a < 2; a++)
      for (let b = 0; b < 2; b++) {
        this.edge(X[0] as number, Y[a] as number, Z[b] as number, X[1] as number, Y[a] as number, Z[b] as number);
        this.edge(X[a] as number, Y[0] as number, Z[b] as number, X[a] as number, Y[1] as number, Z[b] as number);
        this.edge(X[a] as number, Y[b] as number, Z[0] as number, X[a] as number, Y[b] as number, Z[1] as number);
      }
  }
  /** Points scattered over the four sides and the top of a box. */
  boxSurface(r: () => number, x0: number, y0: number, w: number, h: number, n: number, c: Color): void {
    const side = w * h;
    const total = side * 4 + w * w;
    for (let i = 0; i < n; i++) {
      const pick = r() * total;
      const s1 = r();
      const s2 = r();
      if (pick < w * w) {
        this.point(x0 + s1 * w, y0 + h, -w / 2 + s2 * w, c);
        continue;
      }
      const face = Math.floor((pick - w * w) / side);
      const y = y0 + s2 * h;
      if (face === 0) this.point(x0 + s1 * w, y, -w / 2, c);
      else if (face === 1) this.point(x0 + s1 * w, y, w / 2, c);
      else if (face === 2) this.point(x0, y, -w / 2 + s1 * w, c);
      else this.point(x0 + w, y, -w / 2 + s1 * w, c);
    }
  }
  build(pointSize: number, materials: Material[]): { group: Group; positions: Float32Array; attr: BufferAttribute } {
    const group = new Group();
    const g = new BufferGeometry();
    const positions = new Float32Array(this.positions);
    const attr = new BufferAttribute(positions, 3);
    g.setAttribute('position', attr);
    const base = new Float32Array(this.colors);
    const colorAttr = new Float32BufferAttribute(this.colors, 3);
    g.setAttribute('color', colorAttr);
    const tmp = new Color();
    onTheme((theme) => {
      for (let i = 0; i < base.length; i += 3) {
        themedColor(tmp.setRGB(base[i] as number, base[i + 1] as number, base[i + 2] as number), theme, tmp);
        colorAttr.setXYZ(i / 3, tmp.r, tmp.g, tmp.b);
      }
      colorAttr.needsUpdate = true;
    });
    const pm = new PointsMaterial({ size: pointSize, sizeAttenuation: false, vertexColors: true, transparent: true });
    materials.push(pm);
    group.add(new Points(g, pm));
    if (this.edges.length) {
      const lg = new BufferGeometry();
      lg.setAttribute('position', new Float32BufferAttribute(this.edges, 3));
      const lm = new LineBasicMaterial({ color: DIM, transparent: true });
      materials.push(lm);
      onTheme((theme) => themedColor(DIM, theme, lm.color));
      group.add(new LineSegments(lg, lm));
    }
    return { group, positions, attr };
  }
}

const approach = (from: number, to: number, dt: number, speed: number): number =>
  from + (to - from) * Math.min(1, dt * speed);

/** Shared plumbing: outer group, inner group, design switching, opacity. */
function shell(designs: Group[], materials: Material[]) {
  const group = new Group();
  const inner = new Group();
  group.add(inner);
  designs.forEach((d, i) => {
    d.visible = i === 0;
    inner.add(d);
  });
  return {
    group,
    inner,
    designCount: designs.length,
    showDesign(index: number): void {
      designs.forEach((d, i) => (d.visible = i === index % designs.length));
    },
    setOpacity(opacity: number): void {
      for (const m of materials) m.opacity = opacity;
    },
  };
}

/* ------------------------------------------------------------------ */
/* Mizan                                                               */
/* ------------------------------------------------------------------ */

export function makeTrend(pointSize: number): SceneObject {
  const r = rng(3);
  const g = (): number => r() + r() + r() - 1.5;
  const materials: Material[] = [];

  // Design 0: 15 trend lines with noisy years around them.
  const t = new Builder();
  const resid: number[] = [];
  for (let a = 0; a < 15; a++) {
    const rate = 0.24 + (0.25 * a) / 14;
    const z = -0.7 + (1.4 * a) / 14;
    for (let s = 0; s < 44; s++) {
      const onLine = s < 34;
      const u = onLine ? s / 33 : r();
      t.point(-0.95 + 1.9 * u, -0.78 + 1.5 * (rate / 0.49) * u, z, onLine ? TEXT : MID);
      resid.push(g() * (onLine ? 0.07 : 0.3));
    }
  }
  t.edge(-1, -0.85, -0.8, 1, -0.85, -0.8, 1, -0.85, -0.8, 1, -0.85, 0.8, 1, -0.85, 0.8, -1, -0.85, 0.8);
  t.edge(-1, -0.85, 0.8, -1, -0.85, -0.8, -1, -0.85, 0.8, -1, 0.85, 0.8);
  const base = t.positions.slice();
  const trend = t.build(pointSize, materials);

  // Design 1: the step-vs-trend check. One record of yearly values since 1981 (illustrative),
  // and the two explanations Mizan compares: a straight line (in front) and two flat levels with
  // one jump at 2001, NASA's data-source change (behind). The years sit between them, so the two
  // fits pull apart as the object turns.
  const st = new Builder();
  const YEARS = 44;
  const SPLIT = 20; // 1981 + 20 = 2001
  const xs: number[] = [];
  const ys: number[] = [];
  for (let k = 0; k < YEARS; k++) {
    xs.push(-0.95 + (1.9 * k) / (YEARS - 1));
    ys.push((k < SPLIT ? -0.5 : 0.42) + g() * 0.22);
  }
  xs.forEach((x, k) => st.point(x, ys[k] as number, 0, MID));
  // Least-squares line through the years.
  const mx = xs.reduce((a, v) => a + v, 0) / YEARS;
  const my = ys.reduce((a, v) => a + v, 0) / YEARS;
  let sxy = 0;
  let sxx = 0;
  xs.forEach((x, k) => {
    sxy += (x - mx) * ((ys[k] as number) - my);
    sxx += (x - mx) ** 2;
  });
  const slope = sxy / sxx;
  for (let i = 0; i <= 90; i++) {
    const x = -0.95 + (1.9 * i) / 90;
    st.point(x, my + slope * (x - mx), 0.28, LIGHT);
  }
  // The two levels and the jump between them.
  const mean = (a: number[]): number => a.reduce((t, v) => t + v, 0) / a.length;
  const lo = mean(ys.slice(0, SPLIT));
  const hi = mean(ys.slice(SPLIT));
  const xSplit = ((xs[SPLIT - 1] as number) + (xs[SPLIT] as number)) / 2;
  for (let i = 0; i <= 90; i++) {
    const x = -0.95 + (1.9 * i) / 90;
    st.point(x, x < xSplit ? lo : hi, -0.28, TEXT);
  }
  for (let i = 1; i < 14; i++) st.point(xSplit, lo + ((hi - lo) * i) / 14, -0.28, TEXT);
  st.edge(-1, -0.95, -0.4, 1, -0.95, -0.4, -1, -0.95, -0.4, -1, 0.9, -0.4);
  const step = st.build(pointSize, materials);

  // Design 2: 400 tests on pure noise, 5% light up (a fair test's false alarms).
  const gr = new Builder();
  const fooled = new Set<number>();
  while (fooled.size < 20) fooled.add(Math.floor(r() * 400));
  for (let i = 0; i < 400; i++) {
    const x = -0.9 + ((i % 20) / 19) * 1.8;
    const y = -0.9 + (Math.floor(i / 20) / 19) * 1.8;
    gr.point(x, y, fooled.has(i) ? 0.18 : 0, fooled.has(i) ? TEXT : DIM);
  }
  const grid = gr.build(pointSize * 1.3, materials);

  const s = shell([trend.group, step.group, grid.group], materials);
  let noise = 1;
  const apply = (): void => {
    for (let i = 0; i < resid.length; i++) trend.positions[i * 3 + 1] = (base[i * 3 + 1] as number) + (resid[i] as number) * noise;
    trend.attr.needsUpdate = true;
  };
  apply();
  return {
    ...s,
    update(dt, time, hovered) {
      const target = hovered ? 0 : 1;
      if (Math.abs(noise - target) > 0.001) {
        noise = approach(noise, target, dt, 6);
        apply();
      }
      s.inner.rotation.x = 0.32;
      s.inner.rotation.y = -0.55 + 0.4 * Math.sin(time * 0.35);
    },
  };
}

/* ------------------------------------------------------------------ */
/* Eye                                                                 */
/* ------------------------------------------------------------------ */

const IRIS = 0.42;
const PUPIL = 0.14;
const SCLERA = new Color('#8E8F95'); // fully lit; the light below shades it down
const GLOW = new Color('#5CC8FF'); // the scene's vessel colour
const LIGHT_DIR = new Vector3(-0.45, 0.55, 0.7).normalize(); // fixed, in view space

/**
 * Points on the white of the eye: an even Fibonacci shell open where the iris sits (+z), a
 * denser, darker ring around the iris (the limbus), and veins that start near the sides and
 * wander in toward the iris, branching now and then. Returns unit positions and base colours.
 */
function scleraPoints(r: () => number): { positions: number[]; colors: number[] } {
  const positions: number[] = [];
  const colors: number[] = [];
  const add = (x: number, y: number, z: number, c: Color): void => {
    positions.push(x, y, z);
    colors.push(c.r, c.g, c.b);
  };
  const onSphere = (theta: number, phi: number, c: Color): void =>
    add(Math.sin(theta) * Math.cos(phi), Math.sin(theta) * Math.sin(phi), Math.cos(theta), c);

  // The even shell.
  const golden = Math.PI * (3 - Math.sqrt(5));
  const N = 2600;
  for (let i = 0; i < N; i++) {
    const y = 1 - ((i + 0.5) / N) * 2;
    const rr = Math.sqrt(1 - y * y);
    const x = Math.cos(i * golden) * rr;
    const z = Math.sin(i * golden) * rr;
    if (Math.acos(z) < IRIS + 0.03) continue;
    add(x, y, z, SCLERA);
  }

  // The limbus: a narrow, darker band just outside the iris.
  const limbus = SCLERA.clone().multiplyScalar(0.55);
  for (let i = 0; i < 320; i++) {
    const t = r();
    onSphere(IRIS + 0.025 + t * t * 0.07, r() * Math.PI * 2, limbus);
  }

  // Veins: random walks toward the iris (theta falls), drifting sideways a little.
  const vein = (theta: number, phi: number, steps: number, depth: number): void => {
    let drift = (r() - 0.5) * 0.02;
    for (let s = 0; s < steps; s++) {
      theta -= 0.02 * (0.7 + r() * 0.6);
      drift += (r() - 0.5) * 0.008;
      phi += drift / Math.max(0.3, Math.sin(theta));
      if (theta < IRIS + 0.12) return;
      const fade = Math.min(1, (theta - IRIS - 0.12) / 0.35); // fainter near the iris
      onSphere(theta, phi, SCLERA.clone().lerp(GLOW, (0.18 + 0.22 * fade) / (1 + depth * 0.5)));
      if (depth < 2 && r() < 0.06) vein(theta, phi, Math.floor(steps * 0.5), depth + 1);
    }
  };
  // Mostly from the left and right sides, as in a real eye, and a few from above and below.
  const starts = [0, 0.35, -0.4, Math.PI, Math.PI + 0.4, Math.PI - 0.35, Math.PI / 2 + 0.3, -Math.PI / 2 - 0.25];
  for (const phi of starts) vein(1.25 + r() * 0.25, phi + (r() - 0.5) * 0.3, 28 + Math.floor(r() * 18), 0);

  return { positions, colors };
}

const R_FIBRE = 0.9; // fibres end here; the rim runs from here to 1

/** Kinds of dot in the iris, each laid out by its own rule in `layout`. */
const FIBRE = 0;
const RUFF = 1; // the crisp edge of the pupil
const COLLARETTE = 2; // the zigzag ring a little way out from the pupil
const FURROW = 3; // faint broken rings near the rim
const RIM = 4; // the dark band and edge round the outside

export function makeEye(pointSize: number): EyeObject {
  const r = rng(7);
  const materials: Material[] = [];

  // A hidden ball in the background colour: it hides the far side of the shell.
  const occluderMaterial = new MeshBasicMaterial({ color: DARK_BG, transparent: true });
  materials.push(occluderMaterial);
  onTheme((theme) => themedColor(DARK_BG, theme, occluderMaterial.color));
  const occluder = new Mesh(new SphereGeometry(0.965, 40, 28), occluderMaterial);
  occluder.renderOrder = -1;

  // White of the eye (shell, limbus and veins), shaded each frame by the fixed light.
  const pts = scleraPoints(r);
  const unit = new Float32Array(pts.positions);
  const base = new Float32Array(pts.colors);
  const scleraGeometry = new BufferGeometry();
  scleraGeometry.setAttribute('position', new BufferAttribute(unit, 3));
  const shadeAttr = new Float32BufferAttribute(new Float32Array(base.length), 3);
  scleraGeometry.setAttribute('color', shadeAttr);
  const scleraMaterial = new PointsMaterial({ size: pointSize * 0.95, sizeAttenuation: false, vertexColors: true, transparent: true });
  materials.push(scleraMaterial);
  const scleraGroup = new Group();
  const scleraPointsObj = new Points(scleraGeometry, scleraMaterial);
  scleraGroup.add(scleraPointsObj);
  let theme: SceneTheme = sceneTheme;
  const facing = new Quaternion();
  const lastFacing = new Quaternion();
  let dirty = true; // shade on the first frame and after a theme change
  const n = new Vector3();
  const tmp = new Color();
  /** Brightness from the light: a dim side that never goes black, a lit side, a soft rim. */
  const shade = (): void => {
    for (let i = 0; i < unit.length; i += 3) {
      n.set(unit[i] as number, unit[i + 1] as number, unit[i + 2] as number).applyQuaternion(facing);
      const lit = Math.max(0, n.dot(LIGHT_DIR));
      const k = 0.38 + 0.72 * lit;
      tmp.setRGB((base[i] as number) * k, (base[i + 1] as number) * k, (base[i + 2] as number) * k);
      themedColor(tmp, theme, tmp);
      shadeAttr.setXYZ(i / 3, Math.min(1, tmp.r), Math.min(1, tmp.g), Math.min(1, tmp.b));
    }
    shadeAttr.needsUpdate = true;
  };
  onTheme((next) => {
    theme = next;
    dirty = true;
  });
  const sclera = { group: scleraGroup };

  // Iris: dots laid on the front cap of the ball, in the same design as the flat close-up was.
  // Every dot keeps its rule (kind, angle, place from the pupil edge to the rim, a wave) and is
  // laid out again whenever the pupil changes size.
  const kind: number[] = [];
  const angle: number[] = [];
  const place: number[] = [];
  const wave: number[] = [];
  const freq: number[] = [];
  const phase: number[] = [];
  const ib = new Builder();
  const dot = (k: number, a: number, t: number, c: Color, amp = 0, f = 0, ph = 0): void => {
    kind.push(k);
    angle.push(a);
    place.push(t);
    wave.push(amp);
    freq.push(f);
    phase.push(ph);
    ib.point(0, 0, 0, c);
  };
  const FIBRES = 150;
  for (let i = 0; i < FIBRES; i++) {
    const a = (i / FIBRES) * Math.PI * 2 + (r() - 0.5) * 0.02;
    const tone = r();
    const c = tone < 0.12 ? DIM : tone < 0.55 ? MID : tone < 0.9 ? LIGHT : TEXT;
    const reach = 0.7 + r() * 0.3;
    const amp = 0.02 + r() * 0.04;
    const f = 1.5 + r() * 2.5;
    const ph = r() * Math.PI * 2;
    for (let k = 0; k < 14; k++) dot(FIBRE, a, (k / 13) * reach, c, amp, f, ph);
  }
  for (let i = 0; i < 110; i++) dot(RUFF, (i / 110) * Math.PI * 2, 0, TEXT);
  for (let i = 0; i < 130; i++) dot(COLLARETTE, (i / 130) * Math.PI * 2, 0.27, TEXT);
  for (const t of [0.75, 0.88]) {
    for (let i = 0; i < 100; i++) if (r() > 0.35) dot(FURROW, (i / 100) * Math.PI * 2, t, r() < 0.5 ? DIM : MID);
  }
  for (let i = 0; i < 300; i++) {
    const u = r();
    dot(RIM, r() * Math.PI * 2, Math.sqrt(u), u > 0.8 ? MID : DIM);
  }
  for (let i = 0; i < 170; i++) dot(RIM, (i / 170) * Math.PI * 2, 1, LIGHT);
  const irisBuilt = ib.build(pointSize * 0.75, materials);

  /** Lay the iris for a pupil of `rp` (in iris radii): disc radius maps to the angle from the front. */
  const layout = (rp: number): void => {
    const pos = irisBuilt.positions;
    for (let i = 0; i < kind.length; i++) {
      const k = kind[i] as number;
      const t = place[i] as number;
      let a = angle[i] as number;
      let rad: number;
      let lift = 0; // inner parts sit a hair above the surface
      if (k === FIBRE) {
        rad = rp + 0.025 + t * (R_FIBRE - rp - 0.025);
        a += ((wave[i] as number) * Math.sin((freq[i] as number) * t * Math.PI + (phase[i] as number))) / Math.max(rad, 0.25);
        lift = 0.012 * (1 - t);
      } else if (k === RUFF) {
        rad = rp + 0.01;
        lift = 0.013;
      } else if (k === COLLARETTE) {
        rad = rp + (0.24 + 0.035 * Math.sin(a * 16)) * (R_FIBRE - rp);
        lift = 0.01;
      } else if (k === FURROW) {
        rad = rp + t * (R_FIBRE - rp);
      } else {
        rad = R_FIBRE + t * (1 - R_FIBRE);
      }
      const theta = rad * IRIS;
      const R = 1.004 + lift;
      pos[i * 3] = Math.sin(theta) * Math.cos(a) * R;
      pos[i * 3 + 1] = Math.sin(theta) * Math.sin(a) * R;
      pos[i * 3 + 2] = Math.cos(theta) * R;
    }
    irisBuilt.attr.needsUpdate = true;
  };

  // A small light reflection on the upper-left of the iris.
  const glintMaterial = new MeshBasicMaterial({ color: '#FFFFFF', transparent: true });
  materials.push(glintMaterial);
  const glint = new Mesh(new CircleGeometry(0.045, 24), glintMaterial);
  const at = new Vector3(-0.16, 0.18, 0.97).normalize().multiplyScalar(1.012);
  glint.position.copy(at);
  glint.lookAt(at.clone().multiplyScalar(2));

  // A second, fainter reflection low on the right: the fill light.
  const fillMaterial = new MeshBasicMaterial({ color: '#7C7E85', transparent: true });
  materials.push(fillMaterial);
  onTheme((theme) => themedColor(new Color('#7C7E85'), theme, fillMaterial.color));
  const fill = new Mesh(new CircleGeometry(0.022, 16), fillMaterial);
  const fillAt = new Vector3(0.2, -0.17, 0.965).normalize().multiplyScalar(1.012);
  fill.position.copy(fillAt);
  fill.lookAt(fillAt.clone().multiplyScalar(2));

  const s = shell([sclera.group], materials);
  s.inner.add(occluder, irisBuilt.group, glint, fill);

  let pupil = 1;
  let laid = -1;
  let yaw = 0;
  let pitch = 0;
  let yawTarget = 0;
  let pitchTarget = 0;
  let holdSize = 1;
  let holdFor = 0;
  const relayout = (): void => {
    layout((PUPIL * pupil) / IRIS);
    laid = pupil;
  };
  relayout();

  return {
    ...s,
    look(y, p) {
      yawTarget = y;
      pitchTarget = p;
    },
    pupilFor(size, seconds) {
      holdSize = size;
      holdFor = seconds;
    },
    update(dt, _time, hovered) {
      holdFor -= dt;
      pupil = approach(pupil, holdFor > 0 ? holdSize : hovered ? 1.2 : 1, dt, 4);
      if (Math.abs(pupil - laid) > 0.004) relayout();
      yaw = approach(yaw, yawTarget, dt, 6);
      pitch = approach(pitch, pitchTarget, dt, 6);
      s.inner.rotation.set(pitch, yaw, 0);
      // Re-shade only when the eye has turned (gaze, or a spin in focus mode).
      s.group.updateMatrixWorld();
      scleraPointsObj.getWorldQuaternion(facing);
      if (dirty || Math.abs(facing.dot(lastFacing)) < 0.999999) {
        shade();
        lastFacing.copy(facing);
        dirty = false;
      }
    },
  };
}

/* ------------------------------------------------------------------ */
/* Beyond the Streak                                                   */
/* ------------------------------------------------------------------ */

export function makeBars(pointSize: number): SceneObject {
  const r = rng(11);
  const materials: Material[] = [];
  const FLOOR = -0.8;

  // Design 0: users +23% vs bookings +8%.
  const bb = new Builder();
  const W = 0.5;
  const users = 1.6;
  const bookings = (1.6 * 8) / 23;
  bb.boxSurface(r, -0.6, FLOOR, W, users, 560, TEXT);
  bb.boxSurface(r, 0.1, FLOOR, W, bookings, 200, MID);
  bb.box(-0.6, FLOOR, -W / 2, -0.6 + W, FLOOR + users, W / 2);
  bb.box(0.1, FLOOR, -W / 2, 0.1 + W, FLOOR + bookings, W / 2);
  bb.edge(-0.9, FLOOR, -0.5, 0.9, FLOOR, -0.5, 0.9, FLOOR, -0.5, 0.9, FLOOR, 0.5, 0.9, FLOOR, 0.5, -0.9, FLOOR, 0.5, -0.9, FLOOR, 0.5, -0.9, FLOOR, -0.5);
  const barsBuilt = bb.build(pointSize, materials);
  // Raise from the floor, not the middle.
  const bars = new Group();
  bars.position.y = FLOOR;
  barsBuilt.group.position.y = -FLOOR;
  bars.add(barsBuilt.group);
  const barsDesign = new Group();
  barsDesign.add(bars);

  // Design 1: the plan's three parts stacked: $81M, $16M, $23M of $120M.
  const st = new Builder();
  const SW = 0.6;
  let y0 = FLOOR;
  const parts = [
    { m: 81, c: TEXT },
    { m: 16, c: LIGHT },
    { m: 23, c: MID },
  ];
  for (const p of parts) {
    const h = (p.m / 120) * 1.7;
    st.boxSurface(r, -SW / 2, y0, SW, h, Math.round(p.m * 8), p.c);
    st.box(-SW / 2, y0, -SW / 2, SW / 2, y0 + h, SW / 2);
    y0 += h;
  }
  const stack = st.build(pointSize, materials);

  // Design 2: daily users and bookings drifting apart (+23% vs +8%).
  const dv = new Builder();
  for (let i = 0; i < 90; i++) {
    const u = i / 89;
    const x = -0.9 + 1.8 * u;
    const yu = -0.6 + 1.3 * u;
    const yb = -0.6 + 1.3 * u * (8 / 23);
    dv.point(x, yu, 0.12, TEXT);
    dv.point(x, yb, -0.12, MID);
    for (let k = 0; k < 2; k++) dv.point(x, yb + (yu - yb) * r(), (r() - 0.5) * 0.24, DIM);
  }
  dv.edge(-0.95, -0.7, 0, 0.95, -0.7, 0);
  const diverge = dv.build(pointSize, materials);

  const s = shell([barsDesign, stack.group, diverge.group], materials);
  let lift = 1;
  return {
    ...s,
    update(dt, time, hovered) {
      lift = approach(lift, hovered ? 1.15 : 1, dt, 6);
      bars.scale.y = lift;
      s.inner.rotation.x = 0.3;
      s.inner.rotation.y = 0.6 + 0.4 * Math.sin(time * 0.3 + 1.5);
    },
  };
}

/* ------------------------------------------------------------------ */
/* VeriSight AI                                                        */
/* ------------------------------------------------------------------ */

export function makeXray(pointSize: number): SceneObject {
  const r = rng(19);
  const materials: Material[] = [];

  // Design 0: a ribcage seen from the front. Each rib leaves the spine at the back, curves round
  // the side and ends at the front, sloping down as it goes; ribs widen toward the middle.
  const rb = new Builder();
  for (let i = 0; i < 64; i++) rb.point(0, 0.86 - (i / 63) * 1.72, -0.42, TEXT); // spine
  for (let k = 0; k < 10; k++) {
    const y0 = 0.74 - k * 0.14;
    const width = 0.3 + 0.52 * Math.sin(Math.min(1, (k + 1) / 7) * Math.PI * 0.5); // narrow at the top
    for (const side of [-1, 1]) {
      for (let j = 0; j < 40; j++) {
        const t = j / 39;
        const a = t * Math.PI * 0.78; // 0 at the spine, round the side, stopping short of the front
        const x = side * Math.sin(a) * width;
        const z = -0.42 + (1 - Math.cos(a)) * 0.42;
        rb.point(x, y0 - 0.34 * t ** 1.4, z, LIGHT); // ribs slope down toward the front
      }
    }
  }
  for (let i = 0; i < 22; i++) rb.point(0, 0.6 - (i / 21) * 0.62, 0.38, MID); // breastbone
  for (const side of [-1, 1]) {
    for (let j = 0; j < 26; j++) rb.point(side * (0.08 + (j / 25) * 0.62), 0.8 + 0.06 * Math.sin((j / 25) * Math.PI), -0.05, MID); // clavicles
  }
  // Lungs: faint points filling two lobes; one small bright patch high in the right lung.
  for (let i = 0; i < 360; i++) {
    const side = i % 2 ? 1 : -1;
    const u = r();
    const v = r();
    const y = 0.62 - u * 1.25;
    const half = 0.34 * Math.sin(Math.min(1, (u + 0.08) * 1.1) * Math.PI * 0.85);
    rb.point(side * (0.12 + half + (v - 0.5) * 2 * half * 0.9), y, -0.25 + r() * 0.35, DIM);
  }
  for (let i = 0; i < 46; i++) {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r()) * 0.09;
    rb.point(0.4 + Math.cos(a) * d, 0.36 + Math.sin(a) * d, -0.05 + (r() - 0.5) * 0.1, TEXT);
  }
  const ribs = rb.build(pointSize, materials);

  // Design 1: the 32 x 32 evidence map, lifted where the evidence is strongest.
  const em = new Builder();
  for (let i = 0; i < 32; i++) {
    for (let j = 0; j < 32; j++) {
      const x = -0.9 + (j / 31) * 1.8;
      const y = -0.9 + (i / 31) * 1.8;
      const v = Math.exp(-((x - 0.3) ** 2 + (y - 0.35) ** 2) / 0.06) + 0.45 * Math.exp(-((x + 0.35) ** 2 + (y - 0.1) ** 2) / 0.04);
      em.point(x, y * 0.55 - 0.15, -y * 0.8 + v * 0.5, v > 0.5 ? TEXT : v > 0.15 ? MID : DIM);
    }
  }
  const map = em.build(pointSize, materials);

  // Design 2: the recovery network, 520-64-32-10, one dot per unit, layer by layer.
  const nn = new Builder();
  const GAP = 0.042; // the same spacing across and down, so every layer is an even block of dots
  const layer = (x: number, cols: number, rows: number, c: Color): void => {
    for (let a = 0; a < cols; a++)
      for (let b = 0; b < rows; b++) nn.point(x + (a - (cols - 1) / 2) * GAP, (b - (rows - 1) / 2) * GAP, 0, c);
  };
  layer(-0.62, 13, 40, MID); // 520 units
  layer(-0.05, 2, 32, LIGHT); // 64
  layer(0.32, 1, 32, LIGHT); // 32
  layer(0.68, 1, 10, TEXT); // 10
  for (const [x0, x1] of [[-0.3, -0.1], [0, 0.29], [0.35, 0.65]] as const) {
    for (let k = 0; k < 6; k++) nn.edge(x0, -0.6 + 1.2 * r(), 0, x1, -0.5 + 1.0 * r(), 0);
  }
  const net = nn.build(pointSize, materials);

  const s = shell([ribs.group, map.group, net.group], materials);
  let breath = 1;
  return {
    ...s,
    update(dt, time, hovered) {
      breath = approach(breath, hovered ? 1.08 : 1, dt, 5);
      ribs.group.scale.set(breath, 1, breath);
      s.inner.rotation.x = 0.12;
      s.inner.rotation.y = -0.35 + 0.4 * Math.sin(time * 0.32 + 3);
    },
  };
}
