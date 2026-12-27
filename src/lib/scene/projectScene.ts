/**
 * One WebGL canvas behind the home page that places the four project objects. It is fixed on
 * screen, except on phones, where it is part of the page so shapes scroll exactly with it.
 *
 * How it works, in plain English:
 * - The camera is set so one unit in the scene equals one CSS pixel on the plane z = 0,
 *   so an object can be put exactly over any empty HTML element ("slot").
 * - Home position. In the hero each object sits in a slot beside the name. While its
 *   project row scrolls up the window, it slides into the empty slot in that row.
 *   Once the project list has scrolled past, the objects "follow" the visitor: each
 *   glides to a random spot in the window that has no text under it (new spots every time).
 *   There, every 10 to 15 seconds, Mizan and Beyond the Streak glitch into another design.
 *   The eye always stays the eye.
 * - Dragging. Grab the middle of an object to move it anywhere; grab near its edge to spin
 *   it. The eye can only be moved, never spun: it always faces the visitor. Links and buttons under an object still work (dragging never starts on them).
 *   Scrolling sends every object back to its home position and rotation.
 * - Over text, an object fades so the text reads as if the object were behind it.
 * - Objects never overlap: overlapping pairs are pushed apart along the line between them.
 *   The eye is never pushed; whatever overlaps it moves out of the way.
 * - Idle: after a few seconds without input, objects drift and turn very slowly.
 * - The eye always follows the cursor (hovering its project row widens the pupil). Its shape
 *   never changes; it reacts with its pupil.
 * - Focus mode on computers: click an object (without dragging it) and it grows a little
 *   while the rest of the page fades back. Dragging it then spins it (not the eye: it keeps
 *   facing the visitor and watching the cursor), and clicking it again changes its form: Mizan and Beyond the
 *   Streak glitch into their next design, and the eye, which never changes shape, widens its
 *   pupil. Clicking anywhere else, scrolling or pressing Esc leaves focus mode, and the
 *   object turns back to face the visitor.
 * - Give the eye a retina photo and it runs the stage-1 quality gate on it, right in the
 *   browser (src/lib/quality/real.ts); a small panel beside the eye shows the verdict.
 *   Three example photos sit in the hero: drag one onto the eye, or tap it and it flies in.
 *   A visitor's own photo can be dropped on the eye too. Nothing is uploaded.
 *   The pupil widens for a gradeable photo and narrows for a bad one, until the result closes.
 *   The result card goes where it covers no text (see chooseSpot). Dropped on text, the eye glides home.
 * - Phones (below 768px): the eye sits in the middle of the space under the hero buttons and
 *   the other three sit small in a row along the top. Tapping a small shape swaps it into
 *   the middle. Tapping the middle shape enters focus mode: the rest of the page fades back,
 *   dragging spins the shape (the eye too, while it keeps watching the finger), and tapping
 *   it plays its effect (Mizan's lines straighten or scatter, Beyond the Streak shows its next
 *   chart, the eye's pupil widens). Three ways out: tap anywhere else, press "Done", or start
 *   scrolling anywhere off the shape (which scrolls in the same motion). The eye is different:
 *   in its focus mode a finger anywhere off it is something to look at, not a way out, so the
 *   eye leaves only with "Done" (or Esc). Entering focus mode, swapping a shape in or giving the
 *   eye a photo first scrolls the page so the shapes are in view. A photo's result shows only
 *   while the eye is in the middle. Each shape sits in one slot at a time and scrolls
 *   exactly with the page: once its hero spot is off screen and its project row is on screen it
 *   grows in beside the row (and back the other way); phones skip follow mode. Reduced motion: no drifting, turning or glitching;
 *   objects still follow scrolling and can be dragged. Drawing stops when the tab is hidden.
 */

import { PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import { makeBars, makeEye, makeTrend, makeXray, setSceneTheme, type SceneObject, type SceneTheme } from './objects';
import { approach } from './shapes/common';
import { degrade, judge, measure } from '../quality/metrics';
import { REAL_LIMITS, fundusFromFile, fundusFromUrl, type RealFundus } from '../quality/real';
import { comma, content, pageLang } from '../../content/i18n';

type Key = 'mizan' | 'retina' | 'hcgcc' | 'verisight';
const KEYS: readonly Key[] = ['mizan', 'retina', 'hcgcc', 'verisight'];
const FOV = 30;
const GLITCH = 0.42; // seconds
const FADED = 0.2;

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
const smooth = (x: number): number => {
  const t = clamp(x, 0, 1);
  return t * t * (3 - 2 * t);
};

interface Body {
  key: Key;
  obj: SceneObject;
  hero: HTMLElement | null;
  row: HTMLElement | null;
  free: { x: number; y: number; size: number };
  blend: number; // 0 = hero/row slot, 1 = free spot
  off: { x: number; y: number }; // where the visitor dragged it
  rot: { x: number; y: number }; // how the visitor spun it
  x: number;
  y: number;
  radius: number;
  visible: boolean;
  /** On screen (40px margin); `visible` can reach a screen further on phones. */
  onScreen: boolean;
  opacity: number;
  overText: boolean;
  design: number;
  glitch: number; // seconds into a glitch, or -1
  glitchTo: number;
  nextSwitch: number;
  phase: number;
  /** Position before separation (last frame), and the separation offset itself. */
  baseX: number;
  baseY: number;
  sepX: number;
  sepY: number;
  /** Phones: slot position relative to the hero's shape area (eased, so swaps glide). */
  rel: { x: number; y: number; s: number; set: boolean };
  /** Phones: the slot the shape sits in (hero or its project row), and how far it has grown
   *  back in after moving to the other one (0 to 1). */
  anchor: 'hero' | 'row';
  pop: number;
  /** Phones: Mizan's lines held straight by a tap. */
  pressed: boolean;
  /** Computers: grows a little while in focus mode (1 = normal size). */
  zoom: number;
  /** Turn back to face the visitor (after leaving focus mode on a computer). */
  unspin: boolean;
  /** Glide back to its place (the eye, after being dropped on text, where it would fade away). */
  goHome: boolean;
}

/** True for an element that directly holds visible text (or is a control or image). */
function holdsText(el: Element): boolean {
  if (el instanceof HTMLImageElement || el instanceof HTMLInputElement || el instanceof HTMLButtonElement) return true;
  for (const n of Array.from(el.childNodes)) if (n.nodeType === Node.TEXT_NODE && n.textContent?.trim()) return true;
  return false;
}

function textAt(x: number, y: number, r: number, spread: number): boolean {
  const pts: [number, number][] = [
    [0, 0],
    [spread, 0],
    [-spread, 0],
    [0, spread],
    [0, -spread],
    [spread * 0.7, spread * 0.7],
    [-spread * 0.7, spread * 0.7],
    [spread * 0.7, -spread * 0.7],
    [-spread * 0.7, -spread * 0.7],
  ];
  for (const [dx, dy] of pts) {
    const el = document.elementFromPoint(x + dx * r, y + dy * r);
    if (el && holdsText(el)) return true;
  }
  return false;
}

export function mount(canvas: HTMLCanvasElement): void {
  const { ui } = content(pageLang());
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  } catch {
    // No WebGL: the hero hides its empty shape area and the hints about the eye and the shapes.
    document.documentElement.dataset.no3d = '';
    return;
  }
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  renderer.setPixelRatio(dpr);
  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, 1, 1, 10000);

  const pointSize = 2.2 * dpr;
  const eye = makeEye(pointSize);
  const made: Record<Key, SceneObject> = {
    mizan: makeTrend(pointSize),
    retina: eye,
    hcgcc: makeBars(pointSize),
    verisight: makeXray(pointSize),
  };
  const slot = (name: string): HTMLElement | null => document.querySelector<HTMLElement>(`[data-slot="${name}"]`);
  const bodies: Body[] = KEYS.map((key, i) => {
    scene.add(made[key].group);
    return {
      key,
      obj: made[key],
      hero: slot(`hero-${key}`),
      row: slot(`row-${key}`),
      free: { x: 0, y: 0, size: 140 },
      blend: 0,
      off: { x: 0, y: 0 },
      rot: { x: 0, y: 0 },
      x: 0,
      y: 0,
      radius: 0,
      visible: false,
      onScreen: false,
      opacity: 1,
      overText: false,
      design: 0,
      glitch: -1,
      glitchTo: 0,
      nextSwitch: 0,
      phase: i * 2.1 + 0.7,
      baseX: 0,
      baseY: 0,
      sepX: 0,
      sepY: 0,
      rel: { x: 0, y: 0, s: 0, set: false },
      anchor: 'hero',
      pop: 1,
      pressed: false,
      zoom: 1,
      unspin: false, goHome: false,
    };
  });
  const shapeArea = document.querySelector<HTMLElement>('.hero__slots');
  const mslot = (role: string): HTMLElement | null => document.querySelector<HTMLElement>(`[data-mslot="${role}"]`);
  // Phones: which shape is in the middle; the other three sit small in a row along the top
  // (left corner, top middle, right corner). Tapping a small one swaps it with the middle one.
  const role: Record<Key, 'main' | 'left' | 'center' | 'right'> = { retina: 'main', mizan: 'left', verisight: 'center', hcgcc: 'right' };
  const mainKey = (): Key => KEYS.find((k) => role[k] === 'main') ?? 'retina';
  let focus = false;
  let focusKey: Key | null = null; // computers: the object in focus mode (phones use the middle one)
  const doneBtn = document.querySelector<HTMLButtonElement>('[data-scene-done]');
  const projects = document.getElementById('projects');

  let w = 0;
  let h = 0;
  // Touch screens: the window gets taller and shorter as the address bar slides while scrolling.
  // The canvas keeps the tallest height seen at this width (so it never resizes mid-scroll), and
  // its CSS size always equals its drawing size, so a shape is drawn exactly over its slot.
  const touchScreen = window.matchMedia('(hover: none)').matches;
  const resize = (): void => {
    const nw = window.innerWidth;
    const nh = touchScreen && nw === w ? Math.max(h, window.innerHeight) : window.innerHeight;
    if (nw === w && nh === h) return;
    w = nw;
    h = nh;
    fitCanvas(true);
  };

  // Phones (touch, below 768px): the shapes only ever sit in slots that scroll with the page, but
  // a phone scrolls the page before any script runs, so a canvas fixed on screen and redrawn each
  // frame trails the page slightly and catches up when scrolling stops. So on phones the canvas is
  // part of the page instead: a band about three screens tall inside <main>, which the browser
  // scrolls together with the text. Each frame draws the shapes at their place in the page (slot
  // position on screen + scroll), so they stay exactly on their slots whatever the scroll timing.
  // The band moves on (one frame, drawn at its new place) only when the screen nears its edge.
  // The camera stays at the middle of the screen, so shapes look exactly as on the fixed canvas.
  const main = canvas.closest<HTMLElement>('main') ?? document.body;
  let banded = false;
  let bandTop = 0; // in page pixels
  let bandH = 0;
  // Many phone GPUs can't draw a buffer taller than 4096 pixels (they shrink it and the shapes
  // drift), so the band never asks for more than the GPU's limit.
  const gl = renderer.getContext();
  const maxDims = gl.getParameter(gl.MAX_VIEWPORT_DIMS) as Int32Array | null;
  const maxPx = Math.min(maxDims?.[1] || 4096, (gl.getParameter(gl.MAX_RENDERBUFFER_SIZE) as number) || 4096, 4096);
  function fitCanvas(force: boolean): void {
    const z = h / 2 / Math.tan((FOV * Math.PI) / 360);
    const useBand = touchScreen && w < 768;
    if (!useBand) {
      if (banded || force) {
        banded = false;
        canvas.style.position = '';
        canvas.style.top = '';
        renderer.setSize(w, h, true);
        camera.clearViewOffset();
        camera.fov = FOV;
        camera.aspect = w / h;
        camera.position.set(0, 0, z);
        camera.far = z * 4;
        camera.updateProjectionMatrix();
      }
      return;
    }
    const sy = window.scrollY;
    const mr = main.getBoundingClientRect();
    const mainTop = mr.top + sy;
    const mainBottom = mr.bottom + sy;
    const ch = Math.max(1, Math.round(Math.min(h * 3, Math.floor(maxPx / dpr), mainBottom - mainTop)));
    const lo = mainTop;
    const hi = mainBottom - ch;
    // Move the band only when the screen comes within half a screen of an edge it can still pass.
    const roomAbove = sy - bandTop;
    const roomBelow = bandTop + bandH - (sy + h);
    const stale =
      !banded || force || ch !== bandH || (roomAbove < h / 2 && bandTop > lo + 1) || (roomBelow < h / 2 && bandTop < hi - 1) || roomAbove < 0 || roomBelow < 0;
    if (stale) {
      bandTop = clamp(sy - (ch - h) / 2, lo, Math.max(lo, hi));
      if (!banded || ch !== bandH || force) {
        renderer.setSize(w, ch, true);
        bandH = ch;
      }
      banded = true;
      canvas.style.position = 'absolute';
      canvas.style.top = `${bandTop - mainTop}px`;
    }
    // Camera at the middle of the screen; the band is an off-centre window of a taller view.
    const centre = sy + h / 2 - bandTop; // screen middle, in band pixels
    const full = 2 * Math.max(centre, bandH - centre, 1);
    camera.fov = (2 * Math.atan(full / 2 / z) * 180) / Math.PI;
    camera.aspect = w / full;
    camera.position.set(0, 0, z);
    camera.far = z * 4;
    camera.setViewOffset(w, full, 0, full / 2 - centre, w, bandH);
    camera.updateProjectionMatrix();
  }
  resize();

  let clock = 0; // seconds since mount
  let time = 0; // drives idle motion; frozen with reduced motion
  let lastInput = 0;
  let returning = false;
  let freeMode = false;
  let frameNo = 0;
  let wander = 0; // 0..1, eases in when idle and out on any input

  /* ---------- hovering project rows ---------- */
  let hovered: Key | null = null;
  for (const row of document.querySelectorAll<HTMLElement>('[data-project]')) {
    const key = row.dataset.project as Key;
    const on = (): void => {
      hovered = key;
      wake();
    };
    const off = (): void => {
      if (hovered === key) hovered = null;
      wake();
    };
    row.addEventListener('pointerenter', on);
    row.addEventListener('pointerleave', off);
    row.addEventListener('focus', on);
    row.addEventListener('blur', off);
  }

  /* ---------- free spots (after the project list) ---------- */
  const pickFreeSpots = (): void => {
    const chosen: Body[] = [];
    for (const b of bodies) {
      if (w < 768 && b.key !== 'retina') continue;
      const size = clamp(w * 0.11, 110, 180);
      const r = size / 2;
      let spot: { x: number; y: number } | null = null;
      for (let i = 0; i < 90 && !spot; i++) {
        const x = r + 16 + Math.random() * Math.max(1, w - 2 * r - 32);
        const y = r + 72 + Math.random() * Math.max(1, h - 2 * r - 88);
        const clear = chosen.every((o) => Math.hypot(o.free.x - x, o.free.y - y) > o.free.size / 2 + r + 24);
        if (clear && !textAt(x, y, r, 0.95)) spot = { x, y };
      }
      b.free = { ...(spot ?? { x: w - r - 24, y: r + 80 + chosen.length * (size + 24) }), size };
      chosen.push(b);
    }
  };

  /* ---------- dragging ---------- */
  type Drag = { body: Body; mode: 'move' | 'rotate'; x: number; y: number; id: number };
  let drag: Drag | null = null;
  const INTERACTIVE = 'a, button, input, select, textarea, label, summary';
  const hit = (x: number, y: number): { body: Body; d: number } | null => {
    let best: { body: Body; d: number } | null = null;
    for (const b of bodies) {
      if (!b.visible) continue;
      const d = Math.hypot(x - b.x, y - b.y);
      if (d < b.radius && (!best || d < best.d)) best = { body: b, d };
    }
    return best;
  };
  const startDrag = (x: number, y: number, id: number, target: EventTarget | null): boolean => {
    if (target instanceof Element && target.closest(INTERACTIVE)) return false;
    const h1 = hit(x, y);
    if (!h1) return false;
    // Computers in focus mode: only the object in focus can be grabbed (a click elsewhere leaves),
    // and never the eye: it stays facing the visitor so its back never shows.
    if (focus && !isNarrow() && (h1.body.key !== focusKey || h1.body.key === 'retina')) return false;
    // The eye can be moved but never spun; other objects spin when grabbed near the edge.
    const spin = focus || (h1.body.key !== 'retina' && h1.d >= h1.body.radius * 0.6);
    drag = { body: h1.body, mode: spin ? 'rotate' : 'move', x, y, id };
    returning = false;
    h1.body.goHome = false;
    lastInput = clock;
    document.documentElement.style.cursor = drag.mode === 'move' ? 'move' : 'grabbing';
    wake();
    return true;
  };

  /* ---------- phones: swap shapes, focus mode ---------- */
  const isNarrow = (): boolean => w < 768;
  const mainBody = (): Body => bodies.find((b) => b.key === mainKey()) as Body;
  // Corner shapes are small, so a finger gets a little extra room around them.
  const touchHit = (x: number, y: number): Body | null => {
    let best: Body | null = null;
    let bestD = Infinity;
    for (const b of bodies) {
      if (!b.visible) continue;
      const d = Math.hypot(x - b.x, y - b.y);
      const reach = role[b.key] === 'main' ? b.radius : b.radius * 1.4 + 8;
      if (d < reach && d < bestD) [best, bestD] = [b, d];
    }
    return best;
  };
  const swapIn = (key: Key): void => {
    const was = mainKey();
    if (was === key) return;
    const corner = role[key];
    role[key] = 'main';
    role[was] = corner;
    const old = bodies.find((b) => b.key === was) as Body;
    old.rot.x = 0;
    old.rot.y = 0;
    // The photo result belongs to the eye: it goes away with it and comes back with it.
    if (was === 'retina') {
      resultSeq++; // a photo still being checked must not show up over another shape
      if (panel && !panel.hidden) {
        panel.hidden = true;
        parked = true;
      }
    } else if (key === 'retina' && parked && panel) {
      parked = false;
      panel.hidden = false;
      panelSawEye = false;
    }
    wake();
  };

  /* Phones: scroll the page so the shapes (and the result and Done under them) are in view.
     This scroll is ours, so it must not count as the visitor scrolling out of focus mode. */
  let framing: { to: number; done: () => void } | null = null;
  let framingTimer = 0; // ends it if the scroll stops short of its target
  const watchFraming = (): void => {
    window.clearTimeout(framingTimer);
    framingTimer = window.setTimeout(endFraming, 600);
  };
  let framedY = -1; // where our last scroll ended; late scroll events there are ours too
  const endFraming = (): void => {
    const f = framing;
    framing = null;
    window.clearTimeout(framingTimer);
    f?.done();
  };
  const frameShapes = (centre: boolean): Promise<void> => {
    const area = shapeArea?.getBoundingClientRect();
    const place0 = mslot('main')?.getBoundingClientRect();
    if (!isNarrow() || !area || !place0 || place0.width === 0) return Promise.resolve();
    endFraming();
    const vh = window.innerHeight;
    const gap = 12;
    const bottom = Math.max(focus ? doneTop(place0) + 48 : place0.bottom, panel && !panel.hidden ? panelTop(place0) + panel.offsetHeight : 0);
    const spare = vh - (bottom - area.top) - 2 * gap;
    let by = 0;
    // Too tall for the screen: the bottom wins, so the big shape and Done are never cut off.
    if (spare < 0) by = bottom + gap - vh;
    else if (centre) by = area.top - gap - spare / 2;
    else if (bottom + gap > vh) by = bottom + gap - vh;
    else if (area.top < gap) by = area.top - gap;
    const max = document.documentElement.scrollHeight - vh;
    const to = Math.round(clamp(window.scrollY + by, 0, Math.max(0, max)));
    framedY = to;
    if (Math.abs(to - window.scrollY) < 4) return Promise.resolve();
    return new Promise((resolve) => {
      framing = { to, done: resolve };
      watchFraming();
      window.scrollTo({ top: to, behavior: reduced ? 'instant' : 'smooth' });
    });
  };
  // The visitor takes over the scroll: stop treating it as ours.
  const takeOver = (): void => {
    framedY = -1;
    endFraming();
  };
  window.addEventListener('wheel', takeOver, { passive: true });
  window.addEventListener(
    'touchmove',
    () => {
      if (!focus) takeOver(); // in focus mode a finger on a shape never scrolls the page
    },
    { passive: true },
  );
  /** Focus mode on the eye (phones): the finger is something to watch, so touching off it doesn't leave. */
  const eyeFocus = (): boolean => focus && isNarrow() && mainKey() === 'retina';
  /** The object in focus mode: the middle shape on phones, the clicked one on computers. */
  const focused = (): Body | null =>
    !focus ? null : isNarrow() ? mainBody() : (bodies.find((b) => b.key === focusKey) ?? null);
  const enterFocus = (key: Key | null = null): void => {
    if (focus) return;
    focus = true;
    focusKey = key;
    document.documentElement.dataset.sceneFocus = '';
    if (doneBtn && isNarrow()) doneBtn.hidden = false;
    void frameShapes(true);
    wake();
  };
  const exitFocus = (): void => {
    if (!focus) return;
    const was = focused();
    focus = false;
    focusKey = null;
    delete document.documentElement.dataset.sceneFocus;
    if (doneBtn) doneBtn.hidden = true;
    endDrag();
    if (isNarrow()) {
      returning = true; // spin back home
      pointerX = -1;
      pointerY = -1;
    } else if (was) {
      was.unspin = true; // computers: only the focused object turns back; the others stay put
    }
    wake();
  };
  // A tap on the shape in focus mode plays its effect. On computers a click changes its form.
  const play = (b: Body): void => {
    if (b.key === 'retina') eye.pupilFor(1.3, 0.7);
    else if (b.key === 'mizan' && isNarrow()) b.pressed = !b.pressed;
    else startGlitch(b, (b.design + 1) % b.obj.designCount);
    wake();
  };
  doneBtn?.addEventListener('click', exitFocus);
  // Phones: the tap that leaves focus mode must not also press the link that the faded page
  // shows under the finger (the browser sends its click after focus mode has ended).
  // Only that tap: if it became a scroll no click follows, so the next touch ends the wait.
  const eatNextClick = (): void => {
    const stop = (ev: Event): void => {
      ev.preventDefault();
      ev.stopPropagation();
      done();
    };
    const done = (): void => {
      window.removeEventListener('click', stop, true);
      window.removeEventListener('pointerdown', done, true);
      window.clearTimeout(timer);
    };
    const timer = window.setTimeout(done, 1000);
    window.addEventListener('click', stop, true);
    window.addEventListener('pointerdown', done, true);
  };

  let tap: { x: number; y: number; t: number; id: number } | null = null;
  let click: { x: number; y: number; t: number; id: number } | null = null; // computers
  let lookId = -1; // the finger the eye is watching in its focus mode
  window.addEventListener(
    'pointerdown',
    (e) => {
      if (e.button !== 0) return;
      if (!isNarrow()) click = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId };
      // Narrow windows use the phone layout, so a mouse click works there like a tap.
      if (isNarrow()) {
        if (e.target instanceof Element && e.target.closest(INTERACTIVE)) return;
        tap = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId };
        const b = touchHit(e.clientX, e.clientY);
        if (eyeFocus() && (!b || role[b.key] === 'main')) {
          pointerX = e.clientX;
          pointerY = e.clientY;
          lookId = e.pointerId;
          wake();
        }
        if (focus && b && role[b.key] === 'main') {
          pointerX = e.clientX;
          pointerY = e.clientY;
          startDrag(e.clientX, e.clientY, e.pointerId, e.target);
        }
        return;
      }
      if (startDrag(e.clientX, e.clientY, e.pointerId, e.target)) e.preventDefault();
    },
    { capture: true },
  );
  window.addEventListener(
    'pointerup',
    (e) => {
      if (!isNarrow()) {
        // Computers: a click (not a drag) enters focus mode, changes the form of the object
        // in focus, or leaves focus mode when it lands anywhere else.
        const c0 = click;
        click = null;
        if (!c0 || e.pointerId !== c0.id) return;
        if (Math.hypot(e.clientX - c0.x, e.clientY - c0.y) > 6 || performance.now() - c0.t > 500) return;
        const onControl = e.target instanceof Element && !!e.target.closest(INTERACTIVE);
        const h1 = onControl ? null : hit(e.clientX, e.clientY);
        if (!focus) {
          if (h1) enterFocus(h1.body.key);
        } else if (h1 && h1.body.key === focusKey) play(h1.body);
        else exitFocus();
        return;
      }
      const t0 = tap;
      tap = null;
      if (!t0 || e.pointerId !== t0.id) return;
      const moved = Math.hypot(e.clientX - t0.x, e.clientY - t0.y);
      if (moved > 10 || performance.now() - t0.t > 500) return; // a drag or a long press
      const b = touchHit(e.clientX, e.clientY);
      if (!b) {
        if (!eyeFocus() && focus) {
          eatNextClick();
          exitFocus(); // way out 1: tap anywhere else (not for the eye)
        }
        return;
      }
      if (role[b.key] !== 'main') {
        swapIn(b.key);
        void frameShapes(focus);
      } else if (!focus) {
        // Done can appear right under this finger (a shape low on the screen): the same tap must not press it.
        eatNextClick();
        enterFocus();
      } else play(b);
    },
    { capture: true },
  );
  // Touch: keep the page still when a finger lands on a shape it can act on. Anywhere else
  // in focus mode, leave focus mode and let the touch scroll the page (way out 3).
  window.addEventListener(
    'touchstart',
    (e) => {
      const t = e.touches[0];
      if (!t || e.touches.length > 1) return;
      if (e.target instanceof Element && e.target.closest(INTERACTIVE)) return;
      if (isNarrow()) {
        if (!focus) return; // outside focus mode, shapes never block scrolling
        const b = touchHit(t.clientX, t.clientY);
        if (b || eyeFocus()) e.preventDefault(); // the eye watches the finger instead
        else {
          eatNextClick();
          exitFocus();
        }
        return;
      }
      if (hit(t.clientX, t.clientY)) e.preventDefault();
    },
    { passive: false, capture: true },
  );

  let pointerX = -1;
  let pointerY = -1;
  // Mouse position for the eye's gaze. mousemove as well as pointermove, so the gaze still
  // updates in browsers or states where pointer events are throttled.
  window.addEventListener(
    'mousemove',
    (e) => {
      pointerX = e.clientX;
      pointerY = e.clientY;
      wake();
    },
    { passive: true },
  );
  // Mouse left the window: look straight ahead.
  document.documentElement.addEventListener('mouseleave', () => {
    pointerX = -1;
    pointerY = -1;
    wake();
  });

  window.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'mouse' || (focus && drag && e.pointerId === drag.id) || (eyeFocus() && e.pointerId === lookId)) {
        pointerX = e.clientX;
        pointerY = e.clientY;
      }
      lastInput = clock;
      if (drag && e.pointerId === drag.id) {
        const dx = e.clientX - drag.x;
        const dy = e.clientY - drag.y;
        drag.x = e.clientX;
        drag.y = e.clientY;
        if (drag.mode === 'move') {
          drag.body.off.x += dx;
          drag.body.off.y += dy;
        } else {
          drag.body.rot.y += dx * 0.012;
          drag.body.rot.x += dy * 0.012;
        }
      } else if (e.pointerType === 'mouse') {
        const over = e.target instanceof Element && e.target.closest(INTERACTIVE);
        const h1 = over ? null : hit(e.clientX, e.clientY);
        document.documentElement.style.cursor = focus
          ? h1 && h1.body.key === focusKey
            ? h1.body.key === 'retina'
              ? 'pointer'
              : 'grab'
            : ''
          : h1
            ? h1.body.key === 'retina' || h1.d < h1.body.radius * 0.6
              ? 'move'
              : 'grab'
            : '';
      }
      wake();
    },
    { passive: true },
  );
  const endDrag = (): void => {
    if (!drag) return;
    const { body, mode } = drag;
    if (body.key === 'retina' && mode === 'move' && textAt(body.x, body.y, body.radius, 0.6)) body.goHome = true;
    drag = null;
    document.documentElement.style.cursor = '';
    wake();
  };
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);

  window.addEventListener(
    'scroll',
    () => {
      lastInput = clock;
      if (framing) {
        if (Math.abs(window.scrollY - framing.to) < 2) endFraming();
        else watchFraming();
        wake();
        return;
      }
      if (focus && !drag && !(isNarrow() && framedY >= 0 && Math.abs(window.scrollY - framedY) < 4)) exitFocus();
      if (!drag) {
        returning = true;
        // Unwind idle turning so objects take the short way home.
        for (const b of bodies) b.rot.y = Math.atan2(Math.sin(b.rot.y), Math.cos(b.rot.y));
      }
      wake();
    },
    { passive: true },
  );

  /* ---------- per frame ---------- */
  const place = (dt: number): boolean => {
    let busy = !!drag;
    const narrow = w < 768;

    // Enter / leave "follow" mode once the project list has scrolled past.
    const pr = projects?.getBoundingClientRect();
    // Phones skip follow mode: the eye stays in the hero and scrolls away with it.
    const nowFree = !narrow && !!pr && pr.bottom < h * 0.35;
    if (nowFree !== freeMode) {
      freeMode = nowFree;
      if (freeMode) {
        pickFreeSpots();
        for (const b of bodies) b.nextSwitch = clock + 10 + Math.random() * 5;
      } else {
        for (const b of bodies) if (b.design !== 0) startGlitch(b, 0);
      }
    }

    // Keep objects apart (from last frame's positions). The eye never moves for this, and an
    // object being dragged is only pushed when it is dragged onto the eye.
    const inFocus = focused();
    const push = new Map<Body, { x: number; y: number }>(bodies.map((b) => [b, { x: 0, y: 0 }]));
    // (Phones skip this: their slots never overlap, and a swap passes shapes through each other.)
    for (let i = 0; i < bodies.length && !narrow; i++) {
      for (let j = i + 1; j < bodies.length; j++) {
        const a = bodies[i] as Body;
        const c = bodies[j] as Body;
        if (!a.visible || !c.visible) continue;
        let dx = c.baseX - a.baseX;
        let dy = c.baseY - a.baseY;
        let d = Math.hypot(dx, dy);
        if (d < 0.01) [dx, dy, d] = [1, 0, 1];
        const need = a.radius + c.radius + 16 - d;
        if (need <= 0) continue;
        const weight = (o: Body, other: Body): number =>
          o.key === 'retina' || o === inFocus ? 0 : drag?.body === o && other.key !== 'retina' ? 0 : 1;
        const wa = weight(a, c);
        const wc = weight(c, a);
        if (wa + wc === 0) continue;
        const pa = push.get(a) as { x: number; y: number };
        const pc = push.get(c) as { x: number; y: number };
        pa.x -= (dx / d) * need * (wa / (wa + wc));
        pa.y -= (dy / d) * need * (wa / (wa + wc));
        pc.x += (dx / d) * need * (wc / (wa + wc));
        pc.y += (dy / d) * need * (wc / (wa + wc));
      }
    }

    // (Computers hold still in focus mode; phones behave as before.)
    const idle = !reduced && !(focus && !narrow) && clock - lastInput > 2.5 ? 1 : 0;
    wander = approach(wander, idle, dt, idle ? 0.35 : 1.5);
    let anyVisible = false;
    for (const b of bodies) {
      const g = b.obj.group;
      const hr = b.hero?.getBoundingClientRect();
      const rr = b.row?.getBoundingClientRect();
      const heroOk = !!hr && hr.width > 0;
      const rowOk = !!rr && rr.width > 0;
      // Slot position: hero, sliding into the row as the row comes up.
      let sx = w + 400;
      let sy = h / 2;
      let ss = 0;
      const area = narrow ? shapeArea?.getBoundingClientRect() : undefined;
      const place0 = role[b.key];
      const ms = narrow && place0 ? mslot(place0)?.getBoundingClientRect() : undefined;
      // Phones: a shape sits in one slot at a time and scrolls exactly with it. It moves to the
      // other slot (hero or its project row) only once its current one is off screen and the
      // other is on screen, and grows in there, so it never flies across the page over others.
      if (narrow && ms) {
        const onScreen = (r: DOMRect | undefined): boolean => !!r && r.width > 0 && r.bottom > 0 && r.top < h;
        const heroIn = onScreen(ms);
        const rowIn = rowOk && onScreen(rr);
        const want = heroIn && !rowIn ? 'hero' : rowIn && !heroIn ? 'row' : b.anchor;
        if (want !== b.anchor) {
          b.anchor = want;
          b.pop = 0;
        }
        if (b.pop < 1) {
          b.pop = reduced ? 1 : Math.min(1, b.pop + dt / 0.35);
          busy = true;
        }
      }
      if (narrow && b.anchor === 'row' && rowOk) {
        const rw = rr as DOMRect;
        sx = rw.left + rw.width / 2;
        sy = rw.top + rw.height / 2;
        ss = Math.min(rw.width, rw.height) * smooth(b.pop);
      } else if (area && ms && ms.width > 0) {
        // Phones: the shape's place in the hero (middle or a corner), eased so swaps glide.
        const tx = ms.left + ms.width / 2 - area.left;
        const ty = ms.top + ms.height / 2 - area.top;
        const ts = Math.min(ms.width, ms.height);
        const r0 = b.rel;
        if (!r0.set || reduced) Object.assign(r0, { x: tx, y: ty, s: ts, set: true });
        else {
          r0.x = approach(r0.x, tx, dt, 7);
          r0.y = approach(r0.y, ty, dt, 7);
          r0.s = approach(r0.s, ts, dt, 7);
          if (Math.abs(r0.x - tx) + Math.abs(r0.y - ty) + Math.abs(r0.s - ts) > 0.5) busy = true;
        }
        sx = area.left + r0.x;
        sy = area.top + r0.y;
        ss = r0.s * smooth(b.pop);
      } else if (heroOk || rowOk) {
        const t = rowOk && heroOk ? smooth((h - (rr as DOMRect).top) / (h * 0.4)) : rowOk ? 1 : 0;
        const a = (heroOk ? hr : rr) as DOMRect;
        const c = (rowOk ? rr : hr) as DOMRect;
        sx = a.left + a.width / 2 + (c.left + c.width / 2 - (a.left + a.width / 2)) * t;
        sy = a.top + a.height / 2 + (c.top + c.height / 2 - (a.top + a.height / 2)) * t;
        ss = Math.min(a.width, a.height) + (Math.min(c.width, c.height) - Math.min(a.width, a.height)) * t;
      }

      // Blend toward the free spot while following.
      const target = freeMode ? 1 : 0;
      if (Math.abs(b.blend - target) > 0.001) {
        b.blend = reduced ? target : approach(b.blend, target, dt, 2.5);
        busy = true;
      }
      const k = smooth(b.blend);
      let x = sx + (b.free.x - sx) * k;
      let y = sy + (b.free.y - sy) * k;
      const size = ss + (b.free.size - ss) * k;

      // Scrolling sends dragged objects home. Leaving focus mode on a computer only turns the
      // focused object back to face the visitor.
      if ((returning || b.goHome) && drag?.body !== b) {
        b.off.x = approach(b.off.x, 0, dt, 5);
        b.off.y = approach(b.off.y, 0, dt, 5);
        if (Math.abs(b.off.x) + Math.abs(b.off.y) > 0.5) busy = true;
        else b.goHome = false;
      }
      if ((returning || b.unspin) && drag?.body !== b && (narrow || b !== inFocus)) {
        if (b.unspin) b.rot.y = Math.atan2(Math.sin(b.rot.y), Math.cos(b.rot.y)); // the short way round
        b.rot.x = approach(b.rot.x, 0, dt, 5);
        b.rot.y = approach(b.rot.y, 0, dt, 5);
        if (Math.abs(b.rot.x) + Math.abs(b.rot.y) > 0.005) busy = true;
        else b.unspin = false;
      }

      // Computers: the object in focus grows a little.
      const zoomTo = !narrow && b === inFocus ? 1.3 : 1;
      if (Math.abs(b.zoom - zoomTo) > 0.002) {
        b.zoom = reduced ? zoomTo : approach(b.zoom, zoomTo, dt, 8);
        busy = true;
      }

      // Idle drift: a slow wander and a slow turn.
      const drift = wander;
      if (drag?.body !== b && b.key !== 'retina') b.rot.y += dt * 0.05 * wander;
      x += b.off.x + drift * (Math.sin(time * 0.11 + b.phase) * 26 + Math.sin(time * 0.047 + b.phase * 3) * 14);
      y += b.off.y + drift * Math.cos(time * 0.09 + b.phase * 1.7) * 20;

      b.baseX = x;
      b.baseY = y;
      const p = push.get(b) as { x: number; y: number };
      b.sepX = reduced ? p.x : approach(b.sepX, p.x, dt, 10);
      b.sepY = reduced ? p.y : approach(b.sepY, p.y, dt, 10);
      if (Math.abs(b.sepX - p.x) + Math.abs(b.sepY - p.y) > 0.5) busy = true;
      x += b.sepX;
      y += b.sepY;
      b.radius = (size / 2) * 0.82 * b.zoom;
      b.x = x;
      b.y = y;
      // Phones (canvas part of the page): also draw shapes up to a screen off the top or bottom,
      // so a fast flick never shows an empty slot before the next frame.
      const offY = banded ? h : 40;
      b.visible = size > 4 && y + b.radius > -offY && y - b.radius < h + offY && x + b.radius > -40 && x - b.radius < w + 40;
      b.onScreen = b.visible && y + b.radius > -40 && y - b.radius < h + 40;
      g.visible = b.visible;
      if (!b.visible) continue;
      anyVisible = true;

      // Auto design switch while following (never the eye).
      if (freeMode && !reduced && b !== inFocus && b.obj.designCount > 1 && b.glitch < 0 && clock > b.nextSwitch) {
        startGlitch(b, (b.design + 1) % b.obj.designCount);
        b.nextSwitch = clock + 10 + Math.random() * 5;
      }

      // Fade over text (checked every few frames; it reads the page layout).
      if (frameNo % 5 === 0) b.overText = textAt(x, y, b.radius, 0.6);
      // (The eye stays solid while it is in the visitor's hand.)
      const held = b.key === 'retina' && drag?.body === b;
      const op = focus ? (b === inFocus ? 1 : FADED) : b.overText && !held ? FADED : 1;
      if (Math.abs(b.opacity - op) > 0.01) {
        b.opacity = reduced ? op : approach(b.opacity, op, dt, 6);
        busy = true;
      }

      let jitterX = 0;
      let stretch = 1;
      let flicker = 1;
      if (b.glitch >= 0) {
        busy = true;
        b.glitch += dt;
        if (b.glitch >= GLITCH / 2 && b.design !== b.glitchTo) {
          b.design = b.glitchTo;
          b.obj.showDesign(b.design);
        }
        if (b.glitch >= GLITCH) b.glitch = -1;
        else {
          jitterX = (Math.random() - 0.5) * 18;
          stretch = 1 + (Math.random() - 0.5) * 0.5;
          flicker = Math.random() > 0.4 ? 1 : 0.25;
        }
      }

      g.position.set(x - w / 2 + jitterX, h / 2 - y, 0);
      g.scale.set(b.radius * stretch, b.radius, b.radius);
      g.rotation.set(b.rot.x, b.rot.y, 0);
      b.obj.setOpacity(b.opacity * flicker);

      if (b.key === 'retina') {
        // Look at the cursor as if it were a point just in front of the eye (depth ~1.4 eye
        // radii): a cursor on the eye's own rim already turns it clearly, and far-away cursors
        // ease toward the limit (tanh) instead of stopping dead.
        const depth = Math.max(160, b.radius * 1.4);
        const soft = (angle: number, max: number): number => max * Math.tanh(angle / max);
        const lx = pointerX < 0 ? 0 : soft(Math.atan2(pointerX - x, depth), 0.85);
        const ly = pointerY < 0 ? 0 : soft(Math.atan2(pointerY - y, depth), 0.6);
        eye.look(lx, ly);
      }

    }
    // Done sits under the middle place itself (not the shape in it), so it stays put while
    // shapes swap in and out during focus mode.
    const mainPlace = focus && doneBtn ? mslot('main')?.getBoundingClientRect() : undefined;
    if (mainPlace && doneBtn && mainPlace.width > 0) {
      doneBtn.style.left = `${mainPlace.left + mainPlace.width / 2}px`;
      doneBtn.style.top = `${Math.min(window.innerHeight - 64, doneTop(mainPlace))}px`; // the visible height, not the canvas
    }
    // The result panel is fixed on screen: once the eye scrolls away, don't leave it over the text.
    // (A result can arrive just before the eye is on screen; it stays until the eye has come and gone.)
    if (panel && !panel.hidden) {
      if (eyeBody.onScreen) panelSawEye = true;
      // Phones: only while the eye is in the middle of the hero, not beside its project row.
      if ((panelSawEye && !eyeBody.onScreen) || (narrow && eyeBody.anchor === 'row')) panel.hidden = true;
      else placePanel(eyeBody.x, eyeBody.y, eyeBody.radius);
    }
    // The pupil keeps the answer for as long as the result is on screen.
    eye.restAt(panel && !panel.hidden ? verdictPupil : 1);
    if (returning && !busy) returning = false;
    return anyVisible && (busy || !reduced);
  };

  function startGlitch(b: Body, to: number): void {
    if (reduced) {
      b.design = to;
      b.obj.showDesign(to);
      return;
    }
    b.glitch = 0;
    b.glitchTo = to;
  }

  let last = 0;
  let raf = 0;
  const frame = (now: number): void => {
    raf = 0;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
    last = now;
    clock += dt;
    if (!reduced) time += dt;
    frameNo++;
    const keepGoing = place(dt);
    for (const b of bodies) b.obj.update(reduced ? 1 : dt, time, hovered === b.key || b.pressed);
    fitCanvas(false);
    renderer.render(scene, camera);
    if (keepGoing && document.visibilityState === 'visible') raf = requestAnimationFrame(frame);
  };

  function wake(): void {
    if (!raf) {
      last = 0;
      raf = requestAnimationFrame(frame);
    }
  }

  // Frost tints the objects; every other theme keeps their own colours. Recolour and draw once more.
  const pageTheme = (): SceneTheme => (document.documentElement.dataset.theme === 'frost' ? 'frost' : 'default');
  setSceneTheme(pageTheme());
  document.addEventListener('themechange', () => {
    setSceneTheme(pageTheme());
    wake();
  });

  /* ---------- drop a retina photo on the eye ---------- */
  const G = ui.retinaGate;
  const panel = document.querySelector<HTMLElement>('[data-eye-result]');
  const eyeBody = bodies.find((b) => b.key === 'retina') as Body;
  const overEye = (x: number, y: number): boolean => eyeBody.onScreen && Math.hypot(x - eyeBody.x, y - eyeBody.y) < eyeBody.radius * 1.25;
  const SAMPLE = 'text/x-eye-sample';
  const hasPayload = (e: DragEvent): boolean =>
    !!e.dataTransfer && Array.from(e.dataTransfer.types).some((t) => t === 'Files' || t === SAMPLE);

  // Phones: the result sits right under the middle shape, and Done under both.
  function panelTop(place0: DOMRect): number {
    return Math.round(place0.top + place0.height / 2 + (place0.height / 2) * 0.82 + 14);
  }
  function doneTop(place0: DOMRect): number {
    const under = place0.bottom + 36;
    return panel && !panel.hidden ? Math.max(under, panelTop(place0) + panel.offsetHeight + 12) : under;
  }

  function placePanel(x: number, y: number, r: number): void {
    if (!panel || panel.hidden) return;
    const pw = panel.offsetWidth;
    const ph = panel.offsetHeight;
    if (isNarrow()) {
      // Phones: no room beside the eye, so the panel sits under it and moves with the page.
      const place0 = mslot('main')?.getBoundingClientRect();
      panel.style.left = `${Math.round((w - pw) / 2)}px`;
      panel.style.top = `${place0 && place0.width > 0 ? panelTop(place0) : Math.round(y + r + 8)}px`;
      return;
    }
    // Pick a side once the eye is at rest, not while it moves, so the card doesn't jump about.
    const still = Math.hypot(x - lastEye.x, y - lastEye.y) < 1;
    lastEye = { x, y };
    if (!spot || (still && !drag && Math.hypot(x - spot.x, y - spot.y) > 48)) chooseSpot(x, y, r);
    const at = panelAt(spot?.side ?? 'right', x, y, r);
    panel.style.left = `${at.left}px`;
    panel.style.top = `${at.top}px`;
  }

  /* Computers: the full card goes beside the eye, on the side where it covers no text. When neither
     side has room, a small card (the phones' one) goes under or over the eye instead. */
  type Side = 'right' | 'left' | 'below' | 'above';
  const CARD = 320;
  const CARD_MIN = 264;
  let spot: { side: Side; x: number; y: number } | null = null;
  let lastEye = { x: 0, y: 0 };
  let verdictPupil = 1; // the pupil's size while a result shows
  let setVerdict: (compact: boolean) => void = () => {};
  const roomBeside = (side: Side, x: number, r: number): number => (side === 'right' ? w - x : x) - r - 32;
  function shapePanel(side: Side | null, room = CARD): void {
    if (!panel) return;
    const compact = side === null || side === 'below' || side === 'above';
    panel.classList.toggle('is-compact', compact);
    panel.style.width = compact ? '' : `${Math.min(CARD, Math.floor(room))}px`;
    setVerdict(compact);
  }
  function panelAt(side: Side, x: number, y: number, r: number): { left: number; top: number } {
    const pw = panel?.offsetWidth ?? 0;
    const ph = panel?.offsetHeight ?? 0;
    const beside = side === 'right' || side === 'left';
    const left = side === 'right' ? x + r + 20 : side === 'left' ? x - r - 20 - pw : x - pw / 2;
    const top = beside ? y - ph / 2 : side === 'below' ? y + r + 14 : y - r - 14 - ph;
    return {
      left: Math.round(clamp(left, 12, Math.max(12, w - pw - 12))),
      top: Math.round(clamp(top, 72, Math.max(72, window.innerHeight - ph - 12))),
    };
  }
  /** Boxes on screen the card should not cover: lines of text, buttons and the example photos. */
  function textBoxes(): DOMRect[] {
    const main = document.querySelector('main');
    if (!main) return [];
    const boxes = Array.from(main.querySelectorAll('button, .btn, [data-eye-sample]'))
      .filter((el) => !panel?.contains(el))
      .map((el) => el.getBoundingClientRect());
    const walk = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      if (!n.textContent?.trim() || panel?.contains(n)) continue;
      range.selectNodeContents(n);
      boxes.push(...Array.from(range.getClientRects()));
    }
    return boxes.filter((b) => b.width > 1 && b.bottom > 0 && b.top < window.innerHeight);
  }
  function chooseSpot(x: number, y: number, r: number): void {
    if (!panel) return;
    const boxes = textBoxes();
    let best: Side = 'below';
    let least = Infinity;
    for (const side of ['right', 'left', 'below', 'above'] as const) {
      const beside = side === 'right' || side === 'left';
      if (beside && roomBeside(side, x, r) < CARD_MIN) continue;
      shapePanel(side, roomBeside(side, x, r));
      const { left, top } = panelAt(side, x, y, r);
      const right = left + panel.offsetWidth;
      const bottom = top + panel.offsetHeight;
      let covered = 0;
      for (const b of boxes)
        covered += Math.max(0, Math.min(right, b.right) - Math.max(left, b.left)) * Math.max(0, Math.min(bottom, b.bottom) - Math.max(top, b.top));
      // The small card must not slide up over the eye when there is no space under it.
      if (!beside) covered += 100 * Math.max(0, side === 'below' ? y + r - top : bottom - (y - r));
      if (covered < least) [best, least] = [side, covered];
    }
    shapePanel(best, roomBeside(best, x, r));
    spot = { side: best, x, y };
  }

  let resultSeq = 0;
  let panelSawEye = false; // the eye has been on screen since this result arrived
  let parked = false; // phones: a result waiting for the eye to come back to the middle
  /** `own`: the visitor's photo, not one of the examples; only then does the privacy line matter. */
  const showResult = async (source: Promise<RealFundus | null>, own = false): Promise<void> => {
    if (!panel) return;
    const q = <T extends Element>(s: string): T => panel.querySelector<T>(s) as T;
    const verdict = q<HTMLElement>('[data-eye-verdict]');
    const sub = q<HTMLElement>('[data-eye-sub]');
    const warn = q<HTMLElement>('[data-eye-warn]');
    const rows = q<HTMLElement>('[data-eye-rows]');
    const seq = ++resultSeq;
    const result = await source.catch(() => null);
    if (seq !== resultSeq) return; // a newer photo was picked while this one loaded
    panel.hidden = false;
    panelSawEye = false;
    parked = false;
    q<HTMLElement>('[data-eye-private]').hidden = !own;
    sub.hidden = true;
    spot = null; // choose the card's place again for this result
    verdictPupil = 1;
    setVerdict = () => {};
    if (isNarrow()) shapePanel(null);
    if (!result) {
      const old = q<HTMLCanvasElement>('[data-eye-canvas]');
      old.getContext('2d')?.clearRect(0, 0, old.width, old.height); // not the last photo
      verdict.textContent = G.unreadable;
      verdict.classList.add('is-long');
      rows.replaceChildren();
      warn.hidden = true;
      eye.pupilFor(0.75, 1.5);
      void frameShapes(false);
      wake();
      return;
    }
    const f = result.fundus;
    const px = degrade(f, { exposure: 0, contrast: 1, blur: 0 });
    const c = q<HTMLCanvasElement>('[data-eye-canvas]').getContext('2d');
    if (c) {
      const img = c.createImageData(f.size, f.size);
      img.data.set(px);
      c.putImageData(img, 0, 0);
    }
    const m = measure(px, f);
    const problems = judge(m, REAL_LIMITS);
    // Full card: what is wrong as the title, "Ungradeable" under it. Small card: both on one line.
    const { shortOk, shortBad } = ui.eyeGate;
    const why = problems.map((p) => G.reasons[p]).join(comma(pageLang()));
    setVerdict = (compact) => {
      const text = !why ? shortOk : compact ? `${shortBad}: ${why}` : why.charAt(0).toUpperCase() + why.slice(1);
      if (verdict.textContent !== text) verdict.textContent = text;
      sub.textContent = shortBad;
      sub.hidden = !why || compact;
    };
    setVerdict(isNarrow());
    verdict.classList.toggle('is-long', problems.length > 1);
    const L = REAL_LIMITS;
    rows.replaceChildren(
      ...[
        [G.brightness, m.brightness.toFixed(0), m.brightness >= L.brightness[0] && m.brightness <= L.brightness[1]],
        [G.contrastCheck, m.contrast.toFixed(2), m.contrast >= L.contrast],
        [G.sharpness, m.sharpness.toFixed(2), m.sharpness >= L.sharpness],
      ].map(([name, value, ok]) => {
        const li = document.createElement('li');
        // Two parts, so phones can stack them; on computers they read as one line.
        const label = document.createElement('span');
        const reading = document.createElement('span');
        label.textContent = String(name);
        reading.textContent = `${value} · ${ok ? G.pass : G.fail}`;
        li.append(label, ' ', reading);
        if (!ok) li.className = 'fail';
        return li;
      }),
    );
    warn.hidden = result.looksLikeFundus;
    void frameShapes(false);
    verdictPupil = problems.length ? 0.72 : 1.3;
    wake();
  };

  window.addEventListener('dragover', (e) => {
    if (!hasPayload(e)) return;
    e.preventDefault(); // keep the browser from opening the file
    pointerX = e.clientX;
    pointerY = e.clientY;
    lastInput = clock;
    const on = overEye(e.clientX, e.clientY);
    if (e.dataTransfer) e.dataTransfer.dropEffect = on ? 'copy' : 'none';
    eye.pupilFor(on ? 1.25 : 1.1, 0.25);
    wake();
  });
  window.addEventListener('drop', (e) => {
    if (!hasPayload(e)) return;
    e.preventDefault();
    if (!overEye(e.clientX, e.clientY)) return;
    const sample = e.dataTransfer?.getData(SAMPLE);
    const file = e.dataTransfer?.files[0];
    if (sample) void showResult(fundusFromUrl(sample));
    else if (file) void showResult(fundusFromFile(file), true);
  });

  // Tap (or click) an example photo: it flies into the eye, then gets checked.
  window.addEventListener('eye:check', (e) => {
    const { url, from } = (e as CustomEvent<{ url: string; from?: HTMLImageElement }>).detail;
    // Phones: bring the eye to the middle and into view first, then send the photo.
    if (isNarrow()) {
      const ticket = ++resultSeq; // a newer photo, or another shape swapped in, cancels this one
      parked = false;
      const wait = mainKey() === 'retina' || reduced ? 0 : 450;
      swapIn('retina');
      if (panel) panel.hidden = true; // the last photo's result
      void Promise.all([frameShapes(false), new Promise((r) => window.setTimeout(r, wait))]).then(() => {
        if (ticket === resultSeq) sendPhoto(url, from);
      });
      return;
    }
    sendPhoto(url, from);
  });
  function sendPhoto(url: string, from?: HTMLImageElement): void {
    const sent = resultSeq;
    const check = (): void => {
      if (!isNarrow() || sent === resultSeq) void showResult(fundusFromUrl(url));
    };
    if (!from || reduced || !eyeBody.onScreen) return check();
    const a = from.getBoundingClientRect();
    const ghost = from.cloneNode() as HTMLImageElement;
    Object.assign(ghost.style, {
      position: 'fixed', left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px`,
      zIndex: '4', pointerEvents: 'none', borderRadius: '50%',
    });
    document.body.append(ghost);
    const dx = eyeBody.x - (a.left + a.width / 2);
    const dy = eyeBody.y - (a.top + a.height / 2);
    eye.pupilFor(1.25, 0.6);
    wake();
    ghost
      .animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${dx}px, ${dy}px) scale(0.2)`, opacity: 0 }], {
        duration: 520,
        easing: 'cubic-bezier(.5,0,.2,1)',
      })
      .finished.finally(() => {
        ghost.remove();
        check();
      });
  }
  document.documentElement.dataset.eyeReady = '';
  panel?.querySelector('[data-eye-close]')?.addEventListener('click', () => {
    if (panel) panel.hidden = true;
    wake();
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && panel && !panel.hidden) panel.hidden = true;
    if (e.key === 'Escape') exitFocus();
    wake();
  });

  window.addEventListener('resize', () => {
    const wasNarrow = isNarrow();
    resize();
    spot = null;
    if (isNarrow()) shapePanel(null);
    if (focus && wasNarrow !== isNarrow()) exitFocus(); // phone and computer focus modes differ
    if (freeMode) pickFreeSpots();
    wake();
  });
  document.addEventListener('visibilitychange', wake);
  canvas.classList.add('is-ready');
  wake();
}
