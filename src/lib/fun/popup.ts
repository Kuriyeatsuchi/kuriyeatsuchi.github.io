/**
 * Fun mode: Achievements and Contact open in a pop-up instead of scrolling down.
 *
 * How it works: in fun mode those two home sections are hidden (CSS). When a caught button that
 * points at one of them (#achievements, #contact) is clicked, a copy of that section's content is
 * put in a <dialog> and shown. Ids are removed from the copy so they don't clash with the page.
 * The listener sits on the button box, so it runs after drift.ts has had its say: on phones the
 * first tap only makes the button hop (drift.ts cancels it) and opens nothing.
 */
export function startPopup(box: HTMLElement, dialog: HTMLDialogElement): void {
  const body = dialog.querySelector<HTMLElement>('[data-fun-pop-body]');
  if (!body) return;
  box.addEventListener('click', (e) => {
    if (e.defaultPrevented) return;
    const link = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
    const section = link ? document.getElementById(link.hash.slice(1)) : null;
    const inner = section?.querySelector('.container');
    if (!link || !inner) return;
    e.preventDefault();
    const copy = inner.cloneNode(true) as HTMLElement;
    copy.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
    copy.removeAttribute('id');
    body.replaceChildren(...Array.from(copy.childNodes));
    dialog.setAttribute('aria-label', link.firstChild?.textContent?.trim() ?? '');
    dialog.showModal();
    body.scrollTop = 0;
  });
  dialog.querySelector('[data-fun-pop-close]')?.addEventListener('click', () => dialog.close());
  // A click on the dimmed area outside the box closes it.
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });
}
