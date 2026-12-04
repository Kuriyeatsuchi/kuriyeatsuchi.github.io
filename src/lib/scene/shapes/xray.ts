/** VeriSight AI's shape, computers only (see ../objects.ts). */

import {
  Color,
  Material,
} from 'three';
import {
  type SceneObject,
  TEXT,
  LIGHT,
  MID,
  DIM,
  rng,
  Builder,
  approach,
  shell,
} from './common';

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
