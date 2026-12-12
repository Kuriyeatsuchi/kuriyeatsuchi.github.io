/**
 * Fun mode's winged buttons on the home page: they drift around, and you have to catch them.
 *
 * How it works: the buttons start spread over their box (a seeded random, so it looks the same on
 * every visit) and drift slowly in straight lines, turning back at the edges; two that touch push
 * apart and swap directions, so they never overlap. Each button has a little stamina (3 dashes).
 * When the pointer comes close, the button dashes away from it, flapping fast, and the dash slows
 * back to a drift. With no stamina left it is tired: it stops where it is, folds its wings and can
 * be clicked. After 4 s without a dash it is rested again.
 * Sleepy: leave the mouse still for 6 s and they fly over to perch in a row on top of the name and
 * fall asleep (wings folded, a "z" floats up). Move the mouse and they wake and scatter.
 * Keyboard users are never chased: while a button has focus, everything stops.
 * Phones (no hover): the buttons sit in a row; the first tap makes a button hop away, the second
 * catches it and follows the link. With reduced motion nothing moves and every tap works at once.
 * Drawing pauses while the box is off screen or the tab is hidden.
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
  stamina: number;
  /** Seconds until it can dash again. */
  cool: number;
  /** Seconds since its last dash. */
  rest: number;
}

const DRIFT = 22; // pixels per second
const DASH = 520; // pixels per second at the start of a dash
const NEAR = 90; // how close the pointer may come (pixels from the button's edge)
const STAMINA = 3;
const SLEEP_AFTER = 6; // seconds without the mouse moving

export function startDrift(box: HTMLElement): void {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  const wide = window.matchMedia('(min-width: 768px)');
  const buttons = Array.from(box.querySelectorAll<HTMLElement>('[data-fun-btn]'));
  if (!buttons.length) return;
  const rng = mulberry32(2028);
  let bodies: Body[] = [];
  let focused = false;
  let pointer: { x: number; y: number } | null = null;
  const name = document.getElementById('hero-title');
  let idle = 0; // seconds since the mouse last moved
  let asleep = false;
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
        vx: Math.cos(a) * DRIFT,
        vy: Math.sin(a) * DRIFT,
        stamina: STAMINA,
        cool: 0,
        rest: 0,
      };
    });
    place();
  };

  const place = (): void => {
    for (const b of bodies) {
      b.el.style.transform = `translate(${b.x.toFixed(1)}px, ${b.y.toFixed(1)}px)`;
      const speed = Math.hypot(b.vx, b.vy);
      b.el.classList.toggle('is-dashing', speed > DRIFT * 3);
      b.el.classList.toggle('is-tired', b.stamina === 0);
    }
  };

  // Perches in a row on top of the name, in the box's coordinates.
  const perch = (i: number, b: Body): { x: number; y: number } | null => {
    if (!name) return null;
    const n = name.getBoundingClientRect();
    const r = box.getBoundingClientRect();
    // Side by side from the start of the name, with room for the wings between them.
    let x = n.left - r.left + 24;
    for (let k = 0; k < i; k++) x += bodies[k].w + 56;
    return { x, y: n.top - r.top - b.h - 14 };
  };

  const step = (dt: number): void => {
    const W = box.clientWidth;
    const H = box.clientHeight;
    idle += dt;
    if (!asleep && idle > SLEEP_AFTER && !focused) asleep = true;
    if (asleep) {
      bodies.forEach((b, i) => {
        const p = perch(i, b);
        if (!p) return;
        const k = Math.min(1, dt * 1.6);
        b.vx = (p.x - b.x) * 1.6;
        b.vy = (p.y - b.y) * 1.6;
        b.x += (p.x - b.x) * k;
        b.y += (p.y - b.y) * k;
        b.el.classList.toggle('is-asleep', Math.hypot(p.x - b.x, p.y - b.y) < 3);
      });
      return;
    }
    for (const b of bodies) {
      b.cool = Math.max(0, b.cool - dt);
      b.rest += dt;
      if (b.rest > 4 && b.stamina < STAMINA) b.stamina = STAMINA;
      // Close to the pointer: dash away from it (if it still can).
      if (pointer && b.stamina > 0 && b.cool === 0) {
        const nx = Math.max(b.x, Math.min(pointer.x, b.x + b.w));
        const ny = Math.max(b.y, Math.min(pointer.y, b.y + b.h));
        if (Math.hypot(pointer.x - nx, pointer.y - ny) < NEAR) {
          let dx = b.x + b.w / 2 - pointer.x;
          let dy = b.y + b.h / 2 - pointer.y;
          // Pinned against a wall: slip sideways along it instead.
          if ((b.x < 4 && dx < 0) || (b.x > W - b.w - 4 && dx > 0)) dx = -dx * 0.3;
          if ((b.y < 4 && dy < 0) || (b.y > H - b.h - 4 && dy > 0)) dy = -dy * 0.3;
          const len = Math.hypot(dx, dy) || 1;
          const a = Math.atan2(dy / len, dx / len) + (rng() - 0.5) * 0.8;
          b.vx = Math.cos(a) * DASH;
          b.vy = Math.sin(a) * DASH;
          b.stamina -= 1;
          b.cool = 0.45;
          b.rest = 0;
        }
      }
      const tired = b.stamina === 0;
      // A dash slows back down to a drift; a tired button stops.
      const speed = Math.hypot(b.vx, b.vy);
      const target = tired ? 0 : DRIFT;
      if (speed > 0.01) {
        const next = speed + (target - speed) * Math.min(1, dt * (speed > DRIFT ? 3 : 2));
        b.vx *= next / speed;
        b.vy *= next / speed;
      } else if (!tired) {
        const a = rng() * Math.PI * 2;
        b.vx = Math.cos(a) * DRIFT;
        b.vy = Math.sin(a) * DRIFT;
      }
      const pace = focused ? 0 : 1;
      b.x += b.vx * dt * pace;
      b.y += b.vy * dt * pace;
      // Turn back at the edges (no snapping: after a nap they fly back in from the name).
      if (b.x < 0) b.vx = Math.abs(b.vx);
      if (b.y < 0) b.vy = Math.abs(b.vy);
      if (b.x > W - b.w) b.vx = -Math.abs(b.vx);
      if (b.y > H - b.h) b.vy = -Math.abs(b.vy);
    }
    // Keep a small gap between buttons.
    const gap = 56; // room for the wings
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
    step(dt);
    place();
    if (active()) raf = requestAnimationFrame(frame);
    else last = 0;
  };

  const floating = (): boolean => wide.matches && !still.matches;
  const active = (): boolean => floating() && seen && !document.hidden;
  const wake = (): void => {
    if (!raf && active()) raf = requestAnimationFrame(frame);
  };

  const reset = (): void => {
    if (floating()) {
      layout();
      wake();
    } else {
      bodies = [];
      for (const el of buttons) {
        el.style.transform = '';
        el.classList.remove('is-dashing', 'is-tired', 'is-asleep');
      }
    }
  };

  box.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const r = box.getBoundingClientRect();
    pointer = { x: e.clientX - r.left, y: e.clientY - r.top };
  });
  // Any mouse movement on the page wakes them: they scatter back into their box.
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    idle = 0;
    if (!asleep) return;
    asleep = false;
    const W = box.clientWidth;
    const H = box.clientHeight;
    for (const b of bodies) {
      b.el.classList.remove('is-asleep');
      const a = Math.atan2(H * (0.2 + rng() * 0.6) - b.y, W * (0.2 + rng() * 0.6) - b.x);
      b.vx = Math.cos(a) * DASH;
      b.vy = Math.sin(a) * DASH;
      b.cool = 0.6;
      b.stamina = STAMINA;
    }
  });
  box.addEventListener('pointerleave', () => (pointer = null));
  box.addEventListener('focusin', () => (focused = true));
  box.addEventListener('focusout', () => (focused = false));

  // Phones and other touch screens in the plain row: the first tap makes it hop away.
  for (const el of buttons) {
    el.addEventListener('click', (e) => {
      if (floating() || still.matches || el.dataset.caught !== undefined) return;
      e.preventDefault();
      el.dataset.caught = '';
      el.classList.remove('is-hop');
      void el.offsetWidth; // restart the animation
      el.classList.add('is-hop');
    });
  }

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
