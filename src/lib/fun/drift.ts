/**
 * Fun mode's floating buttons on the home page.
 *
 * How it works: the buttons start spread over their box (a seeded random, so it looks the same on
 * every visit) and drift slowly in straight lines, turning back when they reach an edge. Two buttons
 * that touch push apart and swap directions, so they never sit on top of each other. While the
 * pointer is inside the box, or a button has keyboard focus, they glide to a stop so they are easy
 * to click; they set off again when it leaves. Nothing moves on phones or with reduced motion: the
 * CSS lays the buttons out in a plain row there. Drawing pauses while the box is off screen or the
 * tab is hidden.
 */
import { mulberry32 } from '../random';

interface Body {
  el: HTMLElement;
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
}

const SPEED = 22; // pixels per second

export function startDrift(box: HTMLElement): void {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  const wide = window.matchMedia('(min-width: 768px)');
  const buttons = Array.from(box.querySelectorAll<HTMLElement>('[data-fun-btn]'));
  if (!buttons.length) return;
  const rng = mulberry32(2028);
  let bodies: Body[] = [];
  let hold = false; // pointer in the box or a button focused
  let pace = 1; // 0 = stopped, 1 = full speed
  let seen = true;
  let raf = 0;
  let last = 0;

  const layout = (): void => {
    const W = box.clientWidth;
    const H = box.clientHeight;
    const cols = 2;
    const rows = Math.ceil(buttons.length / cols);
    bodies = buttons.map((el, i) => {
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      const cx = ((i % cols) + 0.5) / cols;
      const cy = (Math.floor(i / cols) + 0.5) / rows;
      const a = rng() * Math.PI * 2;
      return {
        el,
        w,
        h,
        x: Math.min(Math.max(0, cx * W - w / 2 + (rng() - 0.5) * W * 0.2), W - w),
        y: Math.min(Math.max(0, cy * H - h / 2 + (rng() - 0.5) * H * 0.15), H - h),
        vx: Math.cos(a) * SPEED,
        vy: Math.sin(a) * SPEED,
      };
    });
    place();
  };

  const place = (): void => {
    for (const b of bodies) b.el.style.transform = `translate(${b.x.toFixed(1)}px, ${b.y.toFixed(1)}px)`;
  };

  const step = (dt: number): void => {
    const W = box.clientWidth;
    const H = box.clientHeight;
    for (const b of bodies) {
      b.x += b.vx * dt * pace;
      b.y += b.vy * dt * pace;
      if (b.x < 0) { b.x = 0; b.vx = Math.abs(b.vx); }
      if (b.y < 0) { b.y = 0; b.vy = Math.abs(b.vy); }
      if (b.x > W - b.w) { b.x = W - b.w; b.vx = -Math.abs(b.vx); }
      if (b.y > H - b.h) { b.y = H - b.h; b.vy = -Math.abs(b.vy); }
    }
    // Keep a small gap between buttons.
    const gap = 12;
    for (let i = 0; i < bodies.length; i++) {
      for (let j = i + 1; j < bodies.length; j++) {
        const a = bodies[i];
        const c = bodies[j];
        const ox = Math.min(a.x + a.w, c.x + c.w) - Math.max(a.x, c.x) + gap;
        const oy = Math.min(a.y + a.h, c.y + c.h) - Math.max(a.y, c.y) + gap;
        if (ox <= 0 || oy <= 0) continue;
        if (ox < oy) {
          const s = a.x < c.x ? -1 : 1;
          a.x += (s * ox) / 2;
          c.x -= (s * ox) / 2;
          [a.vx, c.vx] = [c.vx, a.vx];
        } else {
          const s = a.y < c.y ? -1 : 1;
          a.y += (s * oy) / 2;
          c.y -= (s * oy) / 2;
          [a.vy, c.vy] = [c.vy, a.vy];
        }
      }
    }
  };

  const frame = (now: number): void => {
    raf = 0;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    const target = hold ? 0 : 1;
    pace += (target - pace) * Math.min(1, dt * 4);
    step(dt);
    place();
    if (active()) raf = requestAnimationFrame(frame);
    else last = 0;
  };

  const active = (): boolean => wide.matches && !still.matches && seen && !document.hidden;
  const wake = (): void => {
    if (!raf && active()) raf = requestAnimationFrame(frame);
  };

  const reset = (): void => {
    if (wide.matches && !still.matches) {
      layout();
      wake();
    } else {
      bodies = [];
      for (const el of buttons) el.style.transform = '';
    }
  };

  box.addEventListener('pointerenter', () => (hold = true));
  box.addEventListener('pointerleave', () => (hold = false));
  box.addEventListener('focusin', () => (hold = true));
  box.addEventListener('focusout', () => (hold = false));
  new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    wake();
  }).observe(box);
  document.addEventListener('visibilitychange', wake);
  wide.addEventListener('change', reset);
  still.addEventListener('change', reset);
  let lastW = window.innerWidth;
  window.addEventListener('resize', () => {
    if (window.innerWidth !== lastW) {
      lastW = window.innerWidth;
      reset();
    }
  });
  reset();
}
