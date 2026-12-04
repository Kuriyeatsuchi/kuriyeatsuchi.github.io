/** Shared by every shape: the SceneObject contract, theme colours, the seeded random, the point
 *  Builder and the `shell` that switches designs. See ../objects.ts for what each shape draws. */

import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Group,
  LineBasicMaterial,
  LineSegments,
  Material,
  Points,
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
export const DARK_BG = new Color('#0B0D12');
export type SceneTheme = 'default' | 'frost';
let sceneTheme: SceneTheme = 'default';
const themed: ((theme: SceneTheme) => void)[] = [];
const FROST_TINT = new Color(0.9, 0.97, 1.08); // per-channel multiplier toward ice blue

/** `c` as it should look on the current page. */
export function themedColor(c: Color, theme: SceneTheme, out = new Color()): Color {
  if (theme === 'frost') {
    if (c.equals(DARK_BG)) return out.copy(c); // the hidden ball stays the page colour
    out.copy(c).multiply(FROST_TINT);
    return out.setRGB(Math.min(1, out.r), Math.min(1, out.g), Math.min(1, out.b));
  }
  return out.copy(c);
}

/** Run `apply` now and again whenever the page changes theme. */
export function onTheme(apply: (theme: SceneTheme) => void): void {
  themed.push(apply);
  apply(sceneTheme);
}

/** Switch every object built so far (and every later one) to a theme. */
export function setSceneTheme(theme: SceneTheme): void {
  if (theme === sceneTheme) return;
  sceneTheme = theme;
  for (const apply of themed) apply(theme);
}

export const TEXT = new Color('#E8E6E1');
export const LIGHT = new Color('#B5B3AD');
export const MID = new Color('#9A9890');
export const DIM = new Color('#3D4350');

export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Builder {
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

export const approach = (from: number, to: number, dt: number, speed: number): number =>
  from + (to - from) * Math.min(1, dt * speed);

/** Shared plumbing: outer group, inner group, design switching, opacity. */
export function shell(designs: Group[], materials: Material[]) {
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
