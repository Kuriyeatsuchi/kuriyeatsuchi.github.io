/**
 * The loading look for /status.
 *
 * DotSkeleton: a canvas laid over a region that fills each placeholder block ([data-sk]) with
 * halftone dots, the same dots as the background art. A band of brighter dots sweeps across
 * diagonally (top left to bottom right), in steps and with ragged edges, like the ASCII Magic
 * skeleton loader Yousef liked. When the real content is in place, `dissolve` clears the dots in a
 * ragged diagonal wave from the top left while the content fades in underneath.
 *
 * scramble: a number or short word flickers through random characters and settles left to right,
 * one character at a time (Yousef's "John Wick bounty board" idea). Only Latin letters and digits
 * flicker; punctuation, spaces and Arabic stay put, so the width barely moves.
 *
 * Visitors who prefer reduced motion get still dots, no sweep, no flicker, and an instant swap.
 */

const reduced = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;

interface Dot {
  x: number;
  y: number;
  noise: number;
  diag: number; // x + y: the dot's place along the diagonal
  gone: number; // when (0..1 of the dissolve) this dot disappears
}

const CELL = 6; // px between dot centres
const RADIUS = 1.7;
const FPS = 24;

function mix(a: [number, number, number], b: [number, number, number], t: number): string {
  const c = a.map((v, i) => Math.round(v + ((b[i] as number) - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

function rgbOf(css: string, fallback: [number, number, number]): [number, number, number] {
  const m = css.trim().match(/^#([0-9a-f]{6})$/i);
  if (m) {
    const n = parseInt(m[1] as string, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const r = css.match(/rgba?\(([^)]+)\)/);
  if (r) {
    const [a, b, c] = (r[1] as string).split(',').map((v) => parseFloat(v));
    if (a !== undefined && b !== undefined && c !== undefined) return [a, b, c];
  }
  return fallback;
}

export class DotSkeleton {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private dots: Dot[] = [];
  private span = 0; // the longest diagonal (x + y) of any dot
  private raf = 0;
  private started = 0;
  private dissolveFrom = 0;
  private dissolveMs = 0;
  private finish: (() => void) | null = null;
  private base: [number, number, number];
  private hi: [number, number, number];

  constructor(private host: HTMLElement) {
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'st-skeleton';
    this.canvas.setAttribute('aria-hidden', 'true');
    this.ctx = this.canvas.getContext('2d') as CanvasRenderingContext2D;
    const style = getComputedStyle(host);
    this.base = rgbOf(style.getPropertyValue('--border-strong'), [61, 67, 80]);
    this.hi = rgbOf(style.getPropertyValue('--shade-3'), [134, 132, 127]);
  }

  /** Measure the placeholder blocks and start drawing. */
  start(): void {
    const box = this.host.getBoundingClientRect();
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.ceil(box.width * ratio);
    this.canvas.height = Math.ceil(box.height * ratio);
    this.canvas.style.width = `${box.width}px`;
    this.canvas.style.height = `${box.height}px`;
    this.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    this.dots = [];
    for (const block of this.host.querySelectorAll<HTMLElement>('[data-sk]')) {
      const r = block.getBoundingClientRect();
      const left = r.left - box.left;
      const top = r.top - box.top;
      for (let y = top + CELL / 2; y < top + r.height; y += CELL) {
        for (let x = left + CELL / 2; x < left + r.width; x += CELL) {
          this.dots.push({ x, y, diag: x + y, noise: Math.random(), gone: 0 });
        }
      }
    }
    // Diagonal order for the dissolve, with some randomness so the edge is ragged, not a ruler line.
    this.span = this.dots.reduce((m, d) => Math.max(m, d.diag), 1);
    for (const d of this.dots) d.gone = 0.7 * (d.diag / this.span) + 0.3 * Math.random();
    this.host.append(this.canvas);
    this.started = performance.now();
    let last = 0;
    const frame = (now: number): void => {
      this.raf = requestAnimationFrame(frame);
      if (now - last < 1000 / FPS) return;
      last = now;
      this.draw(now);
    };
    if (reduced()) this.draw(this.started);
    else this.raf = requestAnimationFrame(frame);
  }

  private draw(now: number): void {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    const period = 1700;
    const band = 120;
    const sweep = (((now - this.started) % period) / period) * (this.span + band * 2) - band;
    const progress = this.dissolveMs ? Math.min(1, (now - this.dissolveFrom) / this.dissolveMs) : 0;
    for (const d of this.dots) {
      if (progress > d.gone) continue;
      let t = reduced() ? 0 : Math.max(0, 1 - Math.abs(d.diag - sweep) / band);
      t = Math.max(0, Math.min(1, t + (d.noise - 0.5) * 0.5 * (t > 0 ? 1 : 0)));
      t = Math.round(t * 3) / 3; // steps, not a smooth glow
      ctx.fillStyle = mix(this.base, this.hi, t);
      ctx.beginPath();
      ctx.arc(d.x, d.y, RADIUS, 0, Math.PI * 2);
      ctx.fill();
    }
    if (this.dissolveMs && progress >= 1) this.stop();
  }

  /** Make the dots vanish in random order over `ms`, then remove the canvas. */
  dissolve(ms = 700): Promise<void> {
    if (reduced() || !this.dots.length) {
      this.stop();
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      this.finish = resolve;
      this.dissolveFrom = performance.now();
      this.dissolveMs = ms;
    });
  }

  stop(): void {
    cancelAnimationFrame(this.raf);
    this.canvas.remove();
    const f = this.finish;
    this.finish = null;
    f?.();
  }
}

const DIGITS = '0123456789';
const UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const LOWER = 'abcdefghijklmnopqrstuvwxyz';

function randomLike(c: string): string {
  const pool = DIGITS.includes(c) ? DIGITS : UPPER.includes(c) ? UPPER : LOWER.includes(c) ? LOWER : '';
  return pool ? (pool[Math.floor(Math.random() * pool.length)] as string) : c;
}

/** Flicker the element's text through random characters, settling left to right. */
export function scramble(node: HTMLElement, ms = 900): void {
  const final = node.textContent ?? '';
  if (reduced() || !final.trim()) return;
  const chars = [...final];
  const settle = chars.map((_, i) => 0.25 + (i / Math.max(1, chars.length)) * 0.55 + Math.random() * 0.2);
  const start = performance.now();
  let last = 0;
  const frame = (now: number): void => {
    const t = (now - start) / ms;
    if (t >= 1) {
      node.textContent = final;
      return;
    }
    if (now - last >= 50) {
      last = now;
      node.textContent = chars.map((c, i) => (t >= (settle[i] as number) ? c : randomLike(c))).join('');
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
