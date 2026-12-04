/** Mizan's shape (see ../objects.ts). */

import {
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
