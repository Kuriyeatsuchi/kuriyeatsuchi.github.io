/**
 * Small 3D viewers for the /projects page: each project's shape turning in its own box.
 *
 * How it works: every box is a <canvas data-mini="slug"> with its own small three.js renderer.
 * The shape (the same ones as on the home page, see ./objects.ts) is scaled to fill the box and
 * turned slowly about its vertical axis; with reduced motion it stays still. Hovering or focusing
 * the project's row passes `hovered` to the shape, which plays its own hover effect (the
 * trend lines straighten, the pupil widens, the bars rise, the ribcage breathes). The eye looks
 * toward the mouse; on touch screens it faces forward and glances around slowly. A box only draws while it is on screen and the tab is visible.
 */
import { PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import { makeBars, makeEye, makeTrend, makeXray, setSceneTheme, type EyeObject, type SceneObject } from './objects';

const FOV = 30;
const makers: Record<string, (pointSize: number) => SceneObject> = {
  verisight: makeXray,
  mizan: makeTrend,
  retina: makeEye,
  hcgcc: makeBars,
};

interface Viewer {
  canvas: HTMLCanvasElement;
  renderer: WebGLRenderer;
  scene: Scene;
  camera: PerspectiveCamera;
  obj: SceneObject;
  row: HTMLElement | null;
  visible: boolean;
  hovered: boolean;
  size: number;
  spinning: number | null; // the mouse button that is turning it (pointer id)
}

/** `at`: where the mouse already is, when a mouse move is what started this. */
export function mountMini(canvases: HTMLCanvasElement[], at: { x: number; y: number } | null = null): void {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Phones: small boxes on very sharp screens, so they are drawn at the screen's full sharpness.
  const phone = window.matchMedia('(max-width: 767px)').matches;
  const touch = window.matchMedia('(hover: none)').matches;
  const dpr = Math.min(window.devicePixelRatio || 1, phone ? 3 : 1.5);
  const viewers: Viewer[] = [];
  // /projects: drag a shape with the mouse to turn it, with the same feel as on the home page
  // (projectScene.ts). Only its angle changes, so it can't leave its spot. Touch keeps scrolling.
  const makeSpinnable = (v: Viewer): void => {
    v.canvas.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch' || e.button !== 0) return;
      e.preventDefault(); // no text selection while turning
      v.spinning = e.pointerId;
      v.canvas.setPointerCapture(e.pointerId); // keeps turning if the mouse leaves the box
      wake();
    });
    v.canvas.addEventListener('pointermove', (e) => {
      if (e.pointerId !== v.spinning) return;
      v.obj.group.rotation.y += e.movementX * 0.012;
      v.obj.group.rotation.x += e.movementY * 0.012;
      wake();
    });
    const stop = (e: PointerEvent): void => {
      if (e.pointerId === v.spinning) v.spinning = null;
      wake();
    };
    v.canvas.addEventListener('pointerup', stop);
    v.canvas.addEventListener('pointercancel', stop);
    v.canvas.addEventListener('lostpointercapture', stop);
  };
  for (const canvas of canvases) {
    const make = makers[canvas.dataset.mini ?? ''];
    if (!make) continue;
    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
    } catch {
      return; // No WebGL: the boxes stay empty.
    }
    renderer.setPixelRatio(dpr);
    const scene = new Scene();
    const camera = new PerspectiveCamera(FOV, 1, 1, 10000);
    // Phones: dots shrink with the shape (about the home page's proportions), or they merge into
    // a solid block. 112px is the big shape's radius on a phone's home page.
    const dot = phone ? Math.min(2.2, Math.max(1.1, (2.2 * canvas.clientWidth * 0.4) / 112)) : 2.2;
    const obj = make(dot * dpr);
    scene.add(obj.group);
    const v: Viewer = { canvas, renderer, scene, camera, obj, row: canvas.closest<HTMLElement>('[data-mini-row]'), visible: false, hovered: false, size: 0, spinning: null };
    // wake(): with reduced motion nothing loops, so draw once for each change.
    const hover = (on: boolean) => (): void => {
      v.hovered = on;
      wake();
    };
    v.row?.addEventListener('pointerenter', hover(true));
    v.row?.addEventListener('pointerleave', hover(false));
    v.row?.addEventListener('focusin', hover(true));
    v.row?.addEventListener('focusout', hover(false));
    if (canvas.dataset.spin === 'true') makeSpinnable(v);
    viewers.push(v);
  }
  if (!viewers.length) return;

  const fit = (v: Viewer): void => {
    const s = v.canvas.clientWidth;
    if (!s || s === v.size) return;
    v.size = s;
    v.renderer.setSize(s, s, false);
    v.camera.aspect = 1;
    v.camera.position.set(0, 0, s / 2 / Math.tan((FOV * Math.PI) / 360));
    v.camera.far = v.camera.position.z * 4;
    v.camera.updateProjectionMatrix();
    const over = parseFloat(getComputedStyle(v.canvas).getPropertyValue('--over')) || 1;
    v.obj.group.scale.setScalar((s * 0.4) / over);
  };

  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const v = viewers.find((x) => x.canvas === e.target);
      if (v) v.visible = e.isIntersecting;
    }
    wake();
  });
  viewers.forEach((v) => io.observe(v.canvas));

  let pointer = at;
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return; // a finger is scrolling, not pointing at something
    pointer = { x: e.clientX, y: e.clientY };
    wake();
  }, { passive: true });

  const pageTheme = () => (document.documentElement.dataset.theme === 'frost' ? 'frost' : 'default') as 'frost' | 'default';
  setSceneTheme(pageTheme());
  document.addEventListener('themechange', () => {
    setSceneTheme(pageTheme());
    wake();
  });

  let raf = 0;
  let last = 0;
  let time = 0;
  const frame = (now: number): void => {
    raf = 0;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    time += dt;
    let any = false;
    for (const v of viewers) {
      if (!v.visible) continue;
      any = true;
      fit(v);
      // The eye never spins (as on the home page); it only looks toward the pointer.
      if (!('look' in v.obj) && v.spinning === null) {
        const turn = v.obj.group.rotation;
        if (!reduced) turn.y += dt * 0.25;
        // Once the mouse leaves, a tilted shape stands up again, the short way round.
        if (!v.hovered && turn.x) {
          turn.x = Math.atan2(Math.sin(turn.x), Math.cos(turn.x));
          turn.x = reduced || Math.abs(turn.x) < 0.002 ? 0 : turn.x * Math.exp(-3 * dt);
        }
      }
      if ('look' in v.obj && pointer) {
        const r = v.canvas.getBoundingClientRect();
        // Measured from the eye itself, as on the home page (projectScene.ts): the pointer counts as
        // a point just in front of the eye, so a corner of the box already turns it clearly, and
        // far-away pointers ease toward the limit.
        const depth = r.width * 0.4 * 1.4; // the eye's radius on screen x 1.4
        const soft = (angle: number, max: number): number => max * Math.tanh(angle / max);
        const lx = soft(Math.atan2(pointer.x - (r.left + r.width / 2), depth), 0.85);
        const ly = soft(Math.atan2(pointer.y - (r.top + r.height / 2), depth), 0.6);
        (v.obj as EyeObject).look(lx, ly);
      }
      if ('look' in v.obj && !pointer && touch && !reduced) {
        (v.obj as EyeObject).look(0.3 * Math.sin(time * 0.6), 0.12 * Math.sin(time * 0.37));
      }
      v.obj.update(reduced ? 1 : dt, time, v.hovered); // reduced motion: changes happen at once
      v.renderer.render(v.scene, v.camera);
    }
    if (any && !document.hidden && !reduced) raf = requestAnimationFrame(frame);
    else last = 0;
  };
  function wake(): void {
    if (!raf && !document.hidden) raf = requestAnimationFrame(frame);
  }
  document.addEventListener('visibilitychange', wake);
  window.addEventListener('resize', wake);
}
