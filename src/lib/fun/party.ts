/**
 * Fun mode secret (a short Konami code): press ↑ ↑ ↓ ↓ and the page throws a party for 4 s.
 *
 * How it works: the last four arrow keys are kept; when they read up, up, down, down the html
 * element gets the `fun-party` class, which the CSS in Hero.astro uses to spin the flying
 * buttons and wave the letters of the name. Typing in a field never counts. Reduced motion: off.
 */
export function startParty(): void {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const code = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown'];
  let keys: string[] = [];
  let timer = 0;
  window.addEventListener('keydown', (e) => {
    const t = e.target as HTMLElement;
    if (t.closest('input, textarea, [contenteditable]')) return;
    keys = [...keys, e.key].slice(-code.length);
    if (keys.join() !== code.join()) return;
    keys = [];
    const root = document.documentElement;
    root.classList.remove('fun-party');
    void root.offsetWidth; // restart the animation if it was already running
    root.classList.add('fun-party');
    clearTimeout(timer);
    timer = window.setTimeout(() => root.classList.remove('fun-party'), 4000);
  });
}
