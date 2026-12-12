import type { Content } from './i18n';

/** A project's own links (live app, code, deck...), only the ones that exist. Site paths are
 *  not yet localized: pass them through localize() before use. Used by the Projects menu and /projects. */
export type ProjectLink = { label: string; href: string };

export function projectLinks(c: Content): Record<string, ProjectLink[]> {
  const { hcgcc, mizan, retina, ui, verisight } = c;
  const all: Record<string, (ProjectLink | null)[]> = {
    verisight: [
      verisight.liveAppUrl ? { label: ui.verisight.liveApp, href: verisight.liveAppUrl } : null,
      verisight.codeUrl ? { label: ui.verisight.code, href: verisight.codeUrl } : null,
    ],
    mizan: [
      mizan.liveAppUrl ? { label: ui.mizan.liveApp, href: mizan.liveAppUrl } : null,
      mizan.codeUrl ? { label: ui.mizan.code, href: mizan.codeUrl } : null,
    ],
    retina: [
      retina.liveAppUrl ? { label: ui.retina.liveApp, href: retina.liveAppUrl } : null,
      retina.repoUrl ? { label: ui.retina.code, href: retina.repoUrl } : null,
    ],
    hcgcc: [
      hcgcc.deckHref ? { label: ui.hcgcc.openDeck, href: hcgcc.deckHref } : null,
      { label: ui.hcgccBuilder.heading, href: '/hcgcc#build-title' },
    ],
  };
  const out: Record<string, ProjectLink[]> = {};
  for (const [k, v] of Object.entries(all)) out[k] = v.filter((l): l is ProjectLink => l !== null);
  return out;
}
