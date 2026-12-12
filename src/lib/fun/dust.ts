/**
 * Fun mode on phones: shake the phone and the whole page, background included, turns into sand in
 * the page's own colours, pouring the way you tilt the phone. Tap the screen and it rebuilds itself.
 *
 * How it works:
 * - Shake: devicemotion reports the phone's acceleration; three strong jolts within a second count
 *   as a shake. iPhones only send motion after permission, asked on the first tap of the page.
 * - Picture: every word on screen is redrawn in its own font and colour at its own place on a
 *   hidden canvas; each 2-pixel cell with ink becomes a grain of that colour. The background art's
 *   canvas is copied onto a second one, and its cells become grains by chance, more often where it
 *   is brighter, in the colour they have on screen (up to about 14,000 grains in all).
 * - Sand: a layer in the page's background colour covers the page. Sand rules on a 2-pixel grid:
 *   each grain steps one cell downhill (the way the phone leans, from deviceorientation) if it's
 *   free, else slips diagonally, else stays, so grains pile up and never overlap. The steeper the
 *   tilt, the more steps a frame (up to 9). Grains furthest downhill move first, so a column falls
 *   together. Everything is plain typed arrays, drawn straight into one ImageData a frame.
 * - Tap: each grain glides back to where it came from, then the layer fades and the page is back.
 * Reduced motion: nothing happens.
 */

const CELL = 2; // grid cell and grain size, in pixels
const MAX = 14000;
// The 8 directions, clockwise from right; gravity picks one, slipping tries its neighbours.
const DIRS = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
const LITTLE = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1;

/** Packs a colour the way a Uint32Array view of ImageData expects it. */
function pack(r: number, g: number, b: number): number {
  return LITTLE ? ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0 : ((r << 24) | (g << 16) | (b << 8) | 255) >>> 0;
}

function blank(W: number, H: number): CanvasRenderingContext2D | null {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  return c.getContext('2d', { willReadFrequently: true });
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

/** Every visible word in its own colour, on a clear canvas, at its place on screen. */
function textPixels(W: number, H: number): Uint8ClampedArray | null {
  const ctx = blank(W, H);
  if (!ctx) return null;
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
    ctx.fillStyle = cs.color;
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
    const host = document.querySelector<HTMLElement>('[data-ascii-backdrop]');
    const fade = host ? Number(getComputedStyle(host).opacity) || 0.5 : 0.5;
    const cols = Math.floor(W / CELL);
    const rows = Math.floor(H / CELL);

    // Pick the grains: words first, then the art by chance, brighter cells more often.
    const wc: number[] = [];
    const ac: number[] = [];
    const aw: number[] = [];
    let weight = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const i = (r * CELL * W + c * CELL) * 4;
        if (text[i + 3] > 110) wc.push(r * cols + c);
        else if (art) {
          const w = (art[i] + art[i + 1] + art[i + 2]) / 765;
          if (w > 0.08) { ac.push(r * cols + c); aw.push(w); weight += w; }
        }
      }
    }
    const words = wc.slice(0, MAX);
    const room = MAX - words.length;
    const scale = weight > room ? room / weight : 1;
    const cells = words.slice();
    const fromArt: boolean[] = words.map(() => false);
    for (let k = 0; k < ac.length; k++) if (Math.random() < aw[k] * scale) { cells.push(ac[k]); fromArt.push(true); }

    const n = cells.length;
    const gc = new Int16Array(n);
    const gr = new Int16Array(n);
    const hx = new Int16Array(n);
    const hy = new Int16Array(n);
    const sx = new Float32Array(n);
    const sy = new Float32Array(n);
    const col = new Uint32Array(n);
    const grid = new Uint8Array(cols * rows);
    for (let k = 0; k < n; k++) {
      const c = cells[k] % cols;
      const r = (cells[k] - c) / cols;
      gc[k] = hx[k] = c;
      gr[k] = hy[k] = r;
      grid[cells[k]] = 1;
      const i = (r * CELL * W + c * CELL) * 4;
      // Art at the brightness it has on screen (a touch brighter, so the dust reads).
      const src = fromArt[k] && art ? art : text;
      const m = fromArt[k] ? Math.min(1, fade * 1.4) : 1;
      col[k] = pack(src[i] * m, src[i + 1] * m, src[i + 2] * m);
    }

    active = true;
    const layer = document.createElement('canvas');
    layer.width = W;
    layer.height = H;
    layer.setAttribute('aria-hidden', 'true');
    const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || '#000';
    layer.style.cssText = `position:fixed;inset:0;width:100%;height:100%;z-index:2147483647;background:${bg};touch-action:none;transition:opacity .4s`;
    document.documentElement.appendChild(layer);
    const ctx = layer.getContext('2d');
    if (!ctx) return;
    const img = ctx.createImageData(W, H);
    const px = new Uint32Array(img.data.buffer);
    const order = new Int32Array(n).map((_, k) => k);
    let dir = -1;
    let sinceSort = 0;
    let home = -1; // seconds into the trip home, -1 while loose
    let last = 0;

    const dot = (x: number, y: number, c: number): void => {
      const o = y * W + x;
      px[o] = c; px[o + 1] = c; px[o + W] = c; px[o + W + 1] = c;
    };
    const free = (c: number, r: number): boolean => c >= 0 && r >= 0 && c < cols && r < rows && grid[r * cols + c] === 0;
    const move = (k: number, c: number, r: number): void => {
      grid[gr[k] * cols + gc[k]] = 0;
      gc[k] = c;
      gr[k] = r;
      grid[r * cols + c] = 1;
    };

    const frame = (now: number): void => {
      const dt = last ? Math.min(0.04, (now - last) / 1000) : 0;
      last = now;
      px.fill(0); // clear: the layer's own background shows through
      if (home < 0) {
        const tilt = Math.hypot(tiltX, tiltY);
        if (tilt > 0.1) {
          const d = (Math.round(Math.atan2(tiltY, tiltX) / (Math.PI / 4)) + 8) % 8;
          const [dx, dy] = DIRS[d];
          if (d !== dir || ++sinceSort > 12) {
            dir = d;
            sinceSort = 0;
            order.sort((a, b) => (gc[b] * dx + gr[b] * dy) - (gc[a] * dx + gr[a] * dy));
          }
          const steps = 2 + Math.floor(Math.min(1, tilt) * 7);
          const [ax, ay] = DIRS[(d + 1) % 8];
          const [bx, by] = DIRS[(d + 7) % 8];
          for (let s = 0; s < steps; s++) {
            for (let o = 0; o < n; o++) {
              const k = order[o];
              const c = gc[k];
              const r = gr[k];
              if (free(c + dx, r + dy)) { move(k, c + dx, r + dy); continue; }
              if (Math.random() < 0.5) {
                if (free(c + ax, r + ay)) move(k, c + ax, r + ay);
                else if (free(c + bx, r + by)) move(k, c + bx, r + by);
              } else if (free(c + bx, r + by)) move(k, c + bx, r + by);
              else if (free(c + ax, r + ay)) move(k, c + ax, r + ay);
            }
          }
        }
        for (let k = 0; k < n; k++) dot(gc[k] * CELL, gr[k] * CELL, col[k]);
      } else {
        home += dt;
        const t = Math.min(1, home / 0.7);
        const e = 1 - Math.pow(1 - t, 3);
        for (let k = 0; k < n; k++) {
          const x = Math.round(sx[k] + (hx[k] * CELL - sx[k]) * e);
          const y = Math.round(sy[k] + (hy[k] * CELL - sy[k]) * e);
          if (x >= 0 && y >= 0 && x < W - 1 && y < H - 1) dot(x, y, col[k]);
        }
        if (t >= 1) {
          ctx.putImageData(img, 0, 0);
          layer.style.opacity = '0';
          window.setTimeout(() => { layer.remove(); active = false; }, 420);
          return;
        }
      }
      ctx.putImageData(img, 0, 0);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
    layer.addEventListener('click', () => {
      if (home >= 0) return;
      for (let k = 0; k < n; k++) { sx[k] = gc[k] * CELL; sy[k] = gr[k] * CELL; }
      home = 0;
    });
  }
}
