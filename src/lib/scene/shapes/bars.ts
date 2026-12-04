/** Beyond the Streak's shape (see ../objects.ts). */

import {
  Group,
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
