/**
 * Fun mode on phones: shake the phone and the whole page, background included, turns into white
 * dust that slides around as you tilt the phone. Tap the screen and it puts itself back together.
 *
 * How it works:
 * - Shake: devicemotion reports the phone's acceleration; three strong jolts within a second count
 *   as a shake. iPhones only send motion after permission, asked on the first tap of the page.
 * - Picture: every word on screen is redrawn with its own font at its own place on a hidden canvas;
 *   each 2-pixel cell with ink becomes a white grain. The background art's own canvas is copied
 *   onto a second one, and its cells become grains by chance, more often where it is brighter,
 *   up to about 12,000 grains in all.
 * - Dust: a black layer covers the page and the grains pour like sand the way the phone leans
 *   (deviceorientation's tilt angles). Sand rules on a 2-pixel grid: each grain steps one cell
 *   downhill if it's free, else slips diagonally, else stays, so grains pile up and never overlap.
 *   The steeper the tilt, the more steps a frame. Held flat, the sand rests.
 * - Tap: each grain glides back to where it came from, then the layer fades and the page is back.
 * Reduced motion: nothing happens.
 */
interface Grain {
  c: number; // grid column
  r: number; // grid row
  hx: number; // home, in pixels
  hy: number;
  sx: number; // where the trip home started
  sy: number;
}

const CELL = 2; // grid cell and grain size, in pixels
const MAX = 12000;
// The 8 directions, clockwise from right; gravity picks one, slipping tries its neighbours.
const DIRS = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];

function blank(W: number, H: number): CanvasRenderingContext2D | null {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);
  return ctx;
}

/** The background art as it is on screen, or null if there is none we can read. */
function artPixels(W: number, H: number): Uint8ClampedArray | null {
  const art = document.querySelector<HTMLCanvasElement>('[data-ascii-backdrop] canvas');
  const ctx = blank(W, H);
  if (!art || !ctx) return null;
  const r = art.getBoundingClientRect();
  try {
    ctx.drawImage(art, r.left, r.top, r.width, r.height);
    return ctx.getImageData(0, 0, W, H).data;
  } catch {
    return null;
  }
}

/** Every visible word, white on black, at its place on screen. */
function textPixels(W: number, H: number): Uint8ClampedArray | null {
  const ctx = blank(W, H);
  if (!ctx) return null;
  ctx.fillStyle = '#fff';
  ctx.textBaseline = 'alphabetic';
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const el = n.parentElement;
    const text = n.textContent ?? '';
    if (!el || !text.trim() || el.closest('script, style, [hidden], dialog:not([open])')) continue;
    const box = el.getBoundingClientRect();
    if (box.bottom < 0 || box.top > H || box.width === 0) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || Number(cs.opacity) === 0) continue;
    ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    // One word at a time, so wrapped lines land where they are on screen.
    const re = /\S+/g;
    for (let m = re.exec(text); m; m = re.exec(text)) {
      range.setStart(n, m.index);
      range.setEnd(n, m.index + m[0].length);
      const r = range.getBoundingClientRect();
      if (r.bottom < 0 || r.top > H) continue;
      ctx.fillText(m[0], r.left, r.bottom - r.height * 0.22);
    }
  }
  return ctx.getImageData(0, 0, W, H).data;
}

export function startDust(): void {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!('DeviceMotionEvent' in window)) return;

  let tiltX = 0;
  let tiltY = 0.6; // until the phone reports its tilt, the sand pours down
  let jolts: number[] = [];
  let active = false;

  const motion = (e: DeviceMotionEvent): void => {
    const a = e.acceleration;
    const g = e.accelerationIncludingGravity;
    const mag = a && a.x !== null ? Math.hypot(a.x ?? 0, a.y ?? 0, a.z ?? 0) : g ? Math.abs(Math.hypot(g.x ?? 0, g.y ?? 0, g.z ?? 0) - 9.8) : 0;
    if (mag < 14 || active) return;
    const now = performance.now();
    jolts = [...jolts.filter((t) => now - t < 1000), now];
    if (jolts.length >= 3) {
      jolts = [];
      crumble();
    }
  };
  const orient = (e: DeviceOrientationEvent): void => {
    if (e.beta === null || e.gamma === null) return;
    const portrait = window.innerHeight >= window.innerWidth;
    const gx = Math.max(-1, Math.min(1, e.gamma / 45));
    const gy = Math.max(-1, Math.min(1, e.beta / 45));
    // Landscape turns the screen's axes; angle tells which way.
    const turn = (screen.orientation?.angle ?? 0) % 360;
    if (portrait || turn === 0) { tiltX = gx; tiltY = gy; }
    else if (turn === 90) { tiltX = gy; tiltY = -gx; }
    else { tiltX = -gy; tiltY = gx; }
  };
  const listen = (): void => {
    window.addEventListener('devicemotion', motion);
    window.addEventListener('deviceorientation', orient);
  };

  // Android sends motion straight away; iPhones only after asking, once, from a tap.
  // (Adding the same listener twice does nothing, so both paths are safe.)
  listen();
  type Asking = { requestPermission?: () => Promise<string> };
  const askM = (DeviceMotionEvent as unknown as Asking).requestPermission;
  if (askM) {
    const ask = (): void => {
      void askM().then((s) => {
        if (s !== 'granted') return;
        const askO = (window.DeviceOrientationEvent as unknown as Asking | undefined)?.requestPermission;
        void (askO ? askO() : Promise.resolve('granted')).finally(listen);
      }).catch(() => {});
    };
    window.addEventListener('touchend', ask, { once: true });
  }

  function crumble(): void {
    const W = window.innerWidth;
    const H = window.innerHeight;
    const text = textPixels(W, H);
    if (!text) return;
    const art = artPixels(W, H);
    const cols = Math.floor(W / CELL);
    const rows = Math.floor(H / CELL);
    const words: Grain[] = [];
    const dust: { g: Grain; w: number }[] = [];
    let weight = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const i = (r * CELL * W + c * CELL) * 4;
        const g = { c, r, hx: c * CELL, hy: r * CELL, sx: 0, sy: 0 };
        if (text[i] > 90) words.push(g);
        else if (art) {
          const w = (art[i] + art[i + 1] + art[i + 2]) / 765;
          if (w > 0.08) { dust.push({ g, w }); weight += w; }
        }
      }
    }
    // Words first; the art fills what is left of the budget, brighter cells more likely.
    const room = Math.max(0, MAX - words.length);
    const scale = weight > room ? room / weight : 1;
    const grains = words.concat(dust.filter((d) => Math.random() < d.w * scale).map((d) => d.g));
    const grid = new Uint8Array(cols * rows);
    for (const g of grains) grid[g.r * cols + g.c] = 1;
    const free = (c: number, r: number): boolean => c >= 0 && r >= 0 && c < cols && r < rows && !grid[r * cols + c];
    const move = (g: Grain, c: number, r: number): void => {
      grid[g.r * cols + g.c] = 0;
      g.c = c;
      g.r = r;
      grid[r * cols + c] = 1;
    };
    active = true;
    const layer = document.createElement('canvas');
    layer.width = W;
    layer.height = H;
    layer.setAttribute('aria-hidden', 'true');
    layer.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:2147483647;background:#000;touch-action:none;transition:opacity .4s';
    document.documentElement.appendChild(layer);
    const ctx = layer.getContext('2d');
    if (!ctx) return;
    let home = -1; // seconds into the trip home, -1 while loose
    let last = 0;
    const frame = (now: number): void => {
      const dt = last ? Math.min(0.04, (now - last) / 1000) : 0;
      last = now;
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = '#fff';
      if (home < 0) {
        const tilt = Math.hypot(tiltX, tiltY);
        if (tilt > 0.12) {
          const d = (Math.round(Math.atan2(tiltY, tiltX) / (Math.PI / 4)) + 8) % 8;
          const steps = 1 + Math.floor(tilt * 3);
          const [dx, dy] = DIRS[d];
          // Grains furthest downhill move first, so a column falls together instead of
          // waiting on the grain below it.
          grains.sort((a, b) => (b.c * dx + b.r * dy) - (a.c * dx + a.r * dy));
          for (let s = 0; s < steps; s++) {
            for (const g of grains) {
              if (Math.random() < 0.15) continue; // a little crumble
              if (free(g.c + dx, g.r + dy)) { move(g, g.c + dx, g.r + dy); continue; }
              const turn = Math.random() < 0.5 ? 1 : 7;
              const [ax, ay] = DIRS[(d + turn) % 8];
              const [bx, by] = DIRS[(d + 8 - turn) % 8];
              if (free(g.c + ax, g.r + ay)) move(g, g.c + ax, g.r + ay);
              else if (free(g.c + bx, g.r + by)) move(g, g.c + bx, g.r + by);
            }
          }
        }
        for (const g of grains) ctx.fillRect(g.c * CELL, g.r * CELL, CELL, CELL);
      } else {
        home += dt;
        const k = Math.min(1, home / 0.9);
        const e = 1 - Math.pow(1 - k, 3);
        for (const g of grains) ctx.fillRect(g.sx + (g.hx - g.sx) * e, g.sy + (g.hy - g.sy) * e, CELL, CELL);
        if (k >= 1) {
          layer.style.opacity = '0';
          window.setTimeout(() => { layer.remove(); active = false; }, 420);
          return;
        }
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
    layer.addEventListener('click', () => {
      if (home >= 0) return;
      for (const g of grains) { g.sx = g.c * CELL; g.sy = g.r * CELL; }
      home = 0;
    });
  }
}
