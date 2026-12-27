/** The eye (see ../objects.ts). Its look is final: don't redesign it unless Yousef asks. */

import {
  CanvasTexture,
  CircleGeometry,
  Color,
  Material,
  Mesh,
  MeshBasicMaterial,
  RepeatWrapping,
  SRGBColorSpace,
  SphereGeometry,
  Vector3,
} from 'three';
import {
  type EyeObject,
  DARK_BG,
  themedColor,
  onTheme,
  rng,
  Builder,
  approach,
  shell,
} from './common';

/* ------------------------------------------------------------------ */
/* Eye                                                                 */
/* ------------------------------------------------------------------ */

const IRIS = 0.42;
const PUPIL = 0.14;
const SCLERA = new Color('#6F7076');

/** The iris as a texture: x is the angle around the eye, y runs from the centre (top) to the rim. */
function irisTexture(r: () => number): { texture: CanvasTexture; paint: (pupilFraction: number) => void } {
  const W = 1024;
  const H = 256;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
  const fibres = Array.from({ length: 640 }, () => ({
    x: r() * W,
    width: 0.8 + r() * 2.4,
    alpha: 0.12 + r() * 0.32,
    start: r() * 0.3,
    end: 0.6 + r() * 0.4,
    light: r() < 0.62,
  }));
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = RepeatWrapping;
  texture.anisotropy = 4;
  const paint = (pupilFraction: number): void => {
    const top = Math.round(pupilFraction * H);
    const span = H - top;
    ctx.fillStyle = '#050608';
    ctx.fillRect(0, 0, W, H);
    const base = ctx.createLinearGradient(0, top, 0, H);
    base.addColorStop(0, '#B4B2AC');
    base.addColorStop(0.65, '#86857F');
    base.addColorStop(1, '#5E5E5B');
    ctx.fillStyle = base;
    ctx.fillRect(0, top, W, span);
    ctx.lineCap = 'round';
    for (const f of fibres) {
      ctx.strokeStyle = f.light ? `rgba(226,224,218,${f.alpha})` : `rgba(28,29,33,${f.alpha * 0.45})`;
      ctx.lineWidth = f.width;
      for (const dx of [0, W, -W]) {
        ctx.beginPath();
        ctx.moveTo(f.x + dx, top + f.start * span);
        ctx.lineTo(f.x + dx, top + f.end * span);
        ctx.stroke();
      }
    }
    ctx.fillStyle = '#E8E6E1'; // pupil edge
    ctx.fillRect(0, top, W, 3);
    ctx.fillStyle = '#3C3D42'; // darker rim
    ctx.fillRect(0, H - 16, W, 16);
    ctx.fillStyle = '#B5B3AD';
    ctx.fillRect(0, H - 18, W, 2);
    texture.needsUpdate = true;
  };
  return { texture, paint };
}

export function makeEye(pointSize: number): EyeObject {
  const r = rng(7);
  const materials: Material[] = [];

  // A hidden ball in the background colour: it hides the far side of the shell.
  const occluderMaterial = new MeshBasicMaterial({ color: DARK_BG, transparent: true });
  materials.push(occluderMaterial);
  onTheme((theme) => themedColor(DARK_BG, theme, occluderMaterial.color));
  const occluder = new Mesh(new SphereGeometry(0.965, 40, 28), occluderMaterial);
  occluder.renderOrder = -1;

  // White of the eye: an even Fibonacci shell in one tone, open where the iris sits (+z).
  const b = new Builder();
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < 1500; i++) {
    const y = 1 - ((i + 0.5) / 1500) * 2;
    const rr = Math.sqrt(1 - y * y);
    const x = Math.cos(i * golden) * rr;
    const z = Math.sin(i * golden) * rr;
    if (Math.acos(z) < IRIS + 0.03) continue;
    b.point(x, y, z, SCLERA);
  }
  const sclera = b.build(pointSize * 1.05, materials);

  // Iris: a cap of the sphere (pole turned to face +z) carrying the painted texture.
  const { texture, paint } = irisTexture(r);
  const irisMaterial = new MeshBasicMaterial({ map: texture, transparent: true });
  materials.push(irisMaterial);
  const iris = new Mesh(new SphereGeometry(1.004, 128, 24, 0, Math.PI * 2, 0, IRIS), irisMaterial);
  iris.rotation.x = Math.PI / 2;

  // A small light reflection on the upper-left of the iris.
  const glintMaterial = new MeshBasicMaterial({ color: '#FFFFFF', transparent: true });
  materials.push(glintMaterial);
  const glint = new Mesh(new CircleGeometry(0.045, 24), glintMaterial);
  const at = new Vector3(-0.16, 0.18, 0.97).normalize().multiplyScalar(1.012);
  glint.position.copy(at);
  glint.lookAt(at.clone().multiplyScalar(2));

  const s = shell([sclera.group], materials);
  s.inner.add(occluder, iris, glint);

  let pupil = 1;
  let painted = -1;
  let yaw = 0;
  let pitch = 0;
  let yawTarget = 0;
  let pitchTarget = 0;
  let holdSize = 1;
  let holdFor = 0;
  let rest = 1;
  const repaint = (): void => {
    paint((PUPIL * pupil) / IRIS);
    painted = pupil;
  };
  repaint();

  return {
    ...s,
    look(y, p) {
      yawTarget = y;
      pitchTarget = p;
    },
    pupilFor(size, seconds) {
      holdSize = size;
      holdFor = seconds;
    },
    restAt(size) {
      rest = size;
    },
    update(dt, _time, hovered) {
      holdFor -= dt;
      pupil = approach(pupil, holdFor > 0 ? holdSize : rest === 1 && hovered ? 1.2 : rest, dt, 4);
      if (Math.abs(pupil - painted) > 0.004) repaint();
      yaw = approach(yaw, yawTarget, dt, 6);
      pitch = approach(pitch, pitchTarget, dt, 6);
      s.inner.rotation.set(pitch, yaw, 0);
    },
  };
}
