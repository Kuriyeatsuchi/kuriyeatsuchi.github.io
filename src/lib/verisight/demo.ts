/**
 * VeriSight walk-through: draws the three CEVR-Net stages on a chest X-ray made by code.
 *
 * How it works: `makeExample` paints a simple chest picture (body, lungs, spine, ribs, heart)
 * with a small bright spot in one upper lung, plus film grain, into a 256 x 256 grey image.
 * The "evidence map" is a 32 x 32 grid (as in the report: 32 x 32 for the input image) whose
 * cells are bright near that spot. The three Challenge interventions grey out cells of the
 * picture: everything outside the evidence (context), the evidence itself, or the same shape
 * moved to the other lung (shifted control). The signature strip and the 520-64-32-10 network
 * are diagrams. No model runs here: nothing on screen is a prediction or a result.
 */
import { mulberry32 } from '../random';

export const SIZE = 256;
export const GRID = 32;
const CELL = SIZE / GRID;

export type Intervention = 'context' | 'evidence' | 'control';

export interface Example {
  /** Grey levels 0..1, row by row, SIZE x SIZE. */
  pixels: Float32Array;
  /** Evidence weight 0..1 for each of the GRID x GRID cells. */
  evidence: Float32Array;
  /** The evidence cells moved to the mirror place in the other lung. */
  shifted: Float32Array;
  /** 520 values for the signature strip (decoration, seeded per example). */
  signature: Float32Array;
}

export interface Colors {
  bg: string;
  text: string;
  dim: string;
  border: string;
  accent: string;
}

const smooth = (e0: number, e1: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

/** 1 inside the ellipse, fading to 0 over `soft` (in ellipse radii). */
const ellipse = (x: number, y: number, cx: number, cy: number, rx: number, ry: number, soft = 0.15): number => {
  const d = Math.hypot((x - cx) / rx, (y - cy) / ry);
  return 1 - smooth(1 - soft, 1 + soft, d);
};

export function makeExample(seed: number): Example {
  const rng = mulberry32(seed);
  const side = rng() < 0.5 ? -1 : 1;
  // The spot sits in an upper lung zone, a little different each time.
  const sx = 0.5 + side * (0.17 + rng() * 0.08);
  const sy = 0.3 + rng() * 0.14;
  const sr = 0.035 + rng() * 0.02;
  const pixels = new Float32Array(SIZE * SIZE);
  for (let j = 0; j < SIZE; j++) {
    for (let i = 0; i < SIZE; i++) {
      const x = (i + 0.5) / SIZE;
      const y = (j + 0.5) / SIZE;
      let v = 0.06;
      v += 0.42 * ellipse(x, y, 0.5, 0.58, 0.44, 0.52, 0.08); // body
      const lungs = Math.max(ellipse(x, y, 0.31, 0.47, 0.15, 0.3), ellipse(x, y, 0.69, 0.47, 0.15, 0.3));
      v -= 0.3 * lungs;
      v += 0.16 * ellipse(x, y, 0.59, 0.64, 0.15, 0.13, 0.4); // heart, on the patient's left (viewer's right)
      v += 0.2 * (1 - smooth(0.02, 0.045, Math.abs(x - 0.5))) * smooth(0.06, 0.12, y); // spine
      // Ribs: arcs that curve down and out from the spine.
      const dx = Math.abs(x - 0.5);
      if (dx > 0.04 && dx < 0.42 && y > 0.16 && y < 0.82) {
        const phase = (y - 0.16 - 1.4 * dx * dx) / 0.07;
        const rib = Math.max(0, Math.cos(phase * Math.PI * 2)) ** 10;
        v += 0.12 * rib * lungs + 0.05 * rib;
      }
      v += 0.14 * (1 - smooth(0.008, 0.022, Math.abs(y - (0.19 - 0.2 * dx)))) * smooth(0.04, 0.07, dx) * (1 - smooth(0.26, 0.32, dx)); // collarbones
      v += 0.3 * ellipse(x, y, sx, sy, sr, sr, 0.6); // the spot
      v += (rng() - 0.5) * 0.05; // film grain
      pixels[j * SIZE + i] = Math.min(1, Math.max(0, v));
    }
  }
  const evidence = new Float32Array(GRID * GRID);
  const shifted = new Float32Array(GRID * GRID);
  const spread = sr * 1.3;
  for (let gy = 0; gy < GRID; gy++) {
    for (let gx = 0; gx < GRID; gx++) {
      const x = (gx + 0.5) / GRID;
      const y = (gy + 0.5) / GRID;
      evidence[gy * GRID + gx] = Math.exp(-((x - sx) ** 2 + (y - sy) ** 2) / (2 * spread * spread));
      shifted[gy * GRID + gx] = Math.exp(-((x - (1 - sx)) ** 2 + (y - sy) ** 2) / (2 * spread * spread));
    }
  }
  const signature = new Float32Array(520);
  for (let k = 0; k < signature.length; k++) signature[k] = rng() ** 2;
  return { pixels, evidence, shifted, signature };
}

const MASK_AT = 0.2;

/** Which cells an intervention greys out. */
function maskFor(ex: Example, kind: Intervention): (cell: number) => boolean {
  if (kind === 'context') return (c) => ex.evidence[c] < MASK_AT;
  if (kind === 'evidence') return (c) => ex.evidence[c] >= MASK_AT;
  return (c) => ex.shifted[c] >= MASK_AT;
}

/** The picture, optionally with the evidence map or one intervention drawn over it. */
export function drawImage(
  canvas: HTMLCanvasElement,
  ex: Example,
  view: { evidence?: boolean; intervention?: Intervention },
  col: Colors,
): void {
  const c = canvas.getContext('2d');
  if (!c) return;
  canvas.width = SIZE;
  canvas.height = SIZE;
  const img = c.createImageData(SIZE, SIZE);
  const masked = view.intervention ? maskFor(ex, view.intervention) : null;
  let mean = 0;
  for (let k = 0; k < ex.pixels.length; k++) mean += ex.pixels[k];
  mean /= ex.pixels.length;
  for (let j = 0; j < SIZE; j++) {
    for (let i = 0; i < SIZE; i++) {
      const cell = Math.floor(j / CELL) * GRID + Math.floor(i / CELL);
      const v = masked && masked(cell) ? mean : ex.pixels[j * SIZE + i];
      const g = Math.round(v * 255);
      const p = (j * SIZE + i) * 4;
      img.data[p] = g;
      img.data[p + 1] = g;
      img.data[p + 2] = g;
      img.data[p + 3] = 255;
    }
  }
  c.putImageData(img, 0, 0);

  if (view.evidence) {
    c.fillStyle = col.accent;
    for (let cell = 0; cell < GRID * GRID; cell++) {
      const w = ex.evidence[cell];
      if (w < 0.05) continue;
      c.globalAlpha = 0.15 + 0.6 * w;
      c.fillRect((cell % GRID) * CELL + 0.5, Math.floor(cell / GRID) * CELL + 0.5, CELL - 1, CELL - 1);
    }
    c.globalAlpha = 1;
  }
  if (masked) {
    // Outline the greyed-out cells' edge so the intervention is easy to see.
    c.strokeStyle = col.accent;
    c.lineWidth = 1.5;
    c.beginPath();
    const kind = view.intervention as Intervention;
    const inside = maskFor(ex, kind === 'context' ? 'evidence' : kind);
    for (let cell = 0; cell < GRID * GRID; cell++) {
      if (!inside(cell)) continue;
      const gx = cell % GRID;
      const gy = Math.floor(cell / GRID);
      const x = gx * CELL;
      const y = gy * CELL;
      if (gy === 0 || !inside(cell - GRID)) { c.moveTo(x, y); c.lineTo(x + CELL, y); }
      if (gy === GRID - 1 || !inside(cell + GRID)) { c.moveTo(x, y + CELL); c.lineTo(x + CELL, y + CELL); }
      if (gx === 0 || !inside(cell - 1)) { c.moveTo(x, y); c.lineTo(x, y + CELL); }
      if (gx === GRID - 1 || !inside(cell + 1)) { c.moveTo(x + CELL, y); c.lineTo(x + CELL, y + CELL); }
    }
    c.stroke();
  }
}

/** Fits a canvas to its CSS box at up to 2x pixels and returns the context and size. */
function fit(canvas: HTMLCanvasElement): { c: CanvasRenderingContext2D; w: number; h: number } | null {
  const box = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.max(1, Math.round(box.width * dpr));
  canvas.height = Math.max(1, Math.round(box.height * dpr));
  const c = canvas.getContext('2d');
  if (!c) return null;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, box.width, box.height);
  return { c, w: box.width, h: box.height };
}

/** The 520 cells of the signature, 10 rows of 52; `shown` = how many are filled in. */
export function drawSignature(canvas: HTMLCanvasElement, ex: Example, shown: number, col: Colors): void {
  const f = fit(canvas);
  if (!f) return;
  const { c, w, h } = f;
  const cols = 52;
  const rows = 10;
  const s = Math.min(w / cols, h / rows);
  for (let k = 0; k < 520; k++) {
    const x = (k % cols) * s;
    const y = Math.floor(k / cols) * s;
    if (k < shown) {
      c.fillStyle = col.accent;
      c.globalAlpha = 0.2 + 0.8 * ex.signature[k];
      c.fillRect(x + 0.5, y + 0.5, s - 1, s - 1);
      c.globalAlpha = 1;
    } else {
      c.strokeStyle = col.border;
      c.strokeRect(x + 1, y + 1, s - 2, s - 2);
    }
  }
}

/** The 520-64-32-10 recovery network; `t` from 0 to 1 lights it from left to right. */
export function drawNetwork(canvas: HTMLCanvasElement, t: number, col: Colors, fontMono: string): void {
  const f = fit(canvas);
  if (!f) return;
  const { c, w, h } = f;
  const layers = [520, 64, 32, 10];
  const shownDots = [40, 24, 16, 10]; // 520 and 64 are drawn as a sample of their units
  const top = 8;
  const bottom = h - 24;
  const xs = layers.map((_, i) => 24 + (i / (layers.length - 1)) * (w - 48));
  const ys = shownDots.map((n) => Array.from({ length: n }, (_, k) => top + ((k + 0.5) / n) * (bottom - top)));
  const lit = (i: number): number => Math.min(1, Math.max(0, t * layers.length - i));
  for (let i = 0; i < layers.length - 1; i++) {
    const a = lit(i + 1);
    c.strokeStyle = a > 0 ? col.accent : col.border;
    c.globalAlpha = a > 0 ? 0.12 + 0.18 * a : 0.35;
    c.beginPath();
    for (let p = 0; p < ys[i].length; p += 2) {
      for (let q = 0; q < ys[i + 1].length; q += 2) {
        c.moveTo(xs[i], ys[i][p]);
        c.lineTo(xs[i + 1], ys[i + 1][q]);
      }
    }
    c.stroke();
  }
  c.globalAlpha = 1;
  layers.forEach((n, i) => {
    const a = lit(i);
    c.fillStyle = a > 0 ? col.accent : col.dim;
    ys[i].forEach((y) => c.fillRect(xs[i] - 2, y - 2, 4, 4));
    c.fillStyle = col.dim;
    c.font = `12px ${fontMono}`;
    c.textAlign = 'center';
    c.fillText(String(n), xs[i], h - 6);
  });
}
