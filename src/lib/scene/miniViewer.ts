/**
 * Small 3D viewers for the /projects page: each project's shape turning in its own box.
 *
 * How it works: every box is a <canvas data-mini="slug"> with its own small three.js renderer.
 * The shape (the same ones as on the home page, see ./objects.ts) is scaled to fill the box and
 * turned slowly about its vertical axis; with reduced motion it stays still. Hovering or focusing
 * the project's row passes `hovered` to the shape, which plays its own hover effect (the
 * trend lines straighten, the pupil widens, the bars rise, the ribcage breathes). The eye looks
 * toward the pointer. A box only draws while it is on screen and the tab is visible.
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
}

export function mountMini(canvases: HTMLCanvasElement[]): void {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const viewers: Viewer[] = [];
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
    const obj = make(2.2 * dpr);
    scene.add(obj.group);
    const v: Viewer = { canvas, renderer, scene, camera, obj, row: canvas.closest<HTMLElement>('[data-mini-row]'), visible: false, hovered: false, size: 0 };
    // wake(): with reduced motion nothing loops, so draw once for each change.
    const hover = (on: boolean) => (): void => {
      v.hovered = on;
      wake();
    };
    v.row?.addEventListener('pointerenter', hover(true));
    v.row?.addEventListener('pointerleave', hover(false));
    v.row?.addEventListener('focusin', hover(true));
    v.row?.addEventListener('focusout', hover(false));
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
    v.obj.group.scale.setScalar(s * 0.4);
  };

  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const v = viewers.find((x) => x.canvas === e.target);
      if (v) v.visible = e.isIntersecting;
    }
    wake();
  });
  viewers.forEach((v) => io.observe(v.canvas));

  let pointer: { x: number; y: number } | null = null;
  window.addEventListener('pointermove', (e) => {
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
      if (!reduced && !('look' in v.obj)) v.obj.group.rotation.y += dt * 0.25;
      if ('look' in v.obj && pointer) {
        const r = v.canvas.getBoundingClientRect();
        const dx = (pointer.x - (r.left + r.width / 2)) / window.innerWidth;
        const dy = (pointer.y - (r.top + r.height / 2)) / window.innerHeight;
        (v.obj as EyeObject).look(dx * 1.2, dy * 0.8);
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
