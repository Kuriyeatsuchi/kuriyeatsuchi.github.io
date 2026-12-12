/**
 * Fun mode: click (or tap) the name and its letters fall apart, then put themselves back.
 *
 * How it works: the name's letters are wrapped in their own spans (the heading keeps the whole
 * name as its label for screen readers). A click throws every letter up and sideways with a small
 * spin; gravity pulls them down to the bottom of the window, where they bounce and settle. After
 * about two seconds each letter glides back to its place. Only transforms move, so the page
 * layout never shifts. With reduced motion nothing happens.
 */
interface Letter {
  el: HTMLElement;
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  vr: number;
  floor: number;
}

export function startName(name: HTMLElement): void {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const text = name.textContent ?? '';
  name.setAttribute('aria-label', text);
  name.replaceChildren(
    ...[...text].map((ch) => {
      const s = document.createElement('span');
      s.textContent = ch;
      s.className = 'fun-letter';
      s.setAttribute('aria-hidden', 'true');
      return s;
    }),
  );
  name.classList.add('is-playful');
  const spans = Array.from(name.querySelectorAll<HTMLElement>('.fun-letter'));
  // Each letter waves a little after the one before it during the party (party.ts).
  spans.forEach((s, i) => s.style.setProperty('animation-delay', `${-i * 0.07}s`));
  let letters: Letter[] = [];
  let raf = 0;
  let t = 0;
  let last = 0;
  const FALL = 2.2; // seconds on the floor before going home
  const HOME = 0.8;

  const draw = (): void => {
    for (const l of letters) l.el.style.transform = `translate(${l.x.toFixed(1)}px, ${l.y.toFixed(1)}px) rotate(${l.r.toFixed(1)}deg)`;
  };

  const frame = (now: number): void => {
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    t += dt;
    if (t < FALL) {
      for (const l of letters) {
        l.vy += 2400 * dt;
        l.x += l.vx * dt;
        l.y += l.vy * dt;
        l.r += l.vr * dt;
        if (l.y > l.floor) {
          l.y = l.floor;
          l.vy *= -0.35;
          l.vx *= 0.7;
          l.vr *= 0.6;
        }
      }
    } else {
      // Glide home: each letter keeps where it was at the start of the glide.
      const k = Math.min(1, (t - FALL) / HOME);
      const ease = 1 - Math.pow(1 - k, 3);
      for (const l of letters) {
        const s = l as Letter & { sx?: number; sy?: number; sr?: number };
        if (s.sx === undefined) { s.sx = l.x; s.sy = l.y; s.sr = l.r; }
        l.x = (s.sx ?? 0) * (1 - ease);
        l.y = (s.sy ?? 0) * (1 - ease);
        l.r = (s.sr ?? 0) * (1 - ease);
      }
      if (k >= 1) {
        for (const l of letters) l.el.style.transform = '';
        letters = [];
        raf = 0;
        name.classList.remove('is-falling');
        return;
      }
    }
    draw();
    raf = requestAnimationFrame(frame);
  };

  name.addEventListener('click', () => {
    if (raf) return;
    const bottom = window.innerHeight;
    letters = spans.map((el) => {
      const r = el.getBoundingClientRect();
      return {
        el,
        x: 0,
        y: 0,
        r: 0,
        vx: (Math.random() - 0.5) * 700,
        vy: -300 - Math.random() * 500,
        vr: (Math.random() - 0.5) * 720,
        floor: Math.max(40, bottom - r.bottom - 8),
      };
    });
    t = 0;
    last = 0;
    name.classList.add('is-falling');
    raf = requestAnimationFrame(frame);
  });
}
