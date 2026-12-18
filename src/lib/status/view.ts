/**
 * /status in the browser: loads the live data (data.ts) and draws it in one of two layouts.
 *
 * - Board: a status-page summary ("Active · last GitHub activity 2h ago"), a
 *   30-day activity strip per site, then a GitHub section and a Codeforces section, split by
 *   hairlines.
 * - Cards (Yousef's idea): two rectangular cards side by side. They sit as a dot skeleton for
 *   2 seconds, then the dots dissolve and the numbers flicker into place.
 *
 * The layout is switched with the Mode button (its two dots show which is on; kept in ?layout=). Each region starts as
 * dots in the shape of its content (the <template data-skel> in the page) and dissolves into the
 * real thing when its data is ready. All text from GitHub and Codeforces is put in as text, never
 * as HTML.
 */
import type { Ui } from '../../content/site';
import { loadCodeforces, loadGithub, loadPresence, type CodeforcesData, type GithubData, type Loaded, type Pr, type Presence } from './data';
import { DotSkeleton, scramble } from './reveal';
import { counted } from '../plural';

type Labels = Ui['status'];
type Kid = Node | string | null | false | undefined;

const DAYS = 30; // was 60; the first 30 were empty (Yousef, 2026-12-04)
const CARDS_DELAY = 2000; // Yousef: 2 seconds (was 5, then 3)
const ONLINE_WITHIN = 9.5 * 60 * 1000; // the laptop checks in every 7 minutes; a little slack
const AWAY_AFTER = 10 * 60; // seconds without keyboard or mouse input
const DAY = 86400e3;

function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string> = {}, ...kids: Kid[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') e.className = v;
    else e.setAttribute(k, v);
  }
  for (const kid of kids) if (kid !== null && kid !== false && kid !== undefined) e.append(kid);
  return e;
}

const fill = (template: string, vars: Record<string, string | number>): string =>
  template.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''));

const wait = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

export function startStatus(): void {
  const found = document.querySelector<HTMLElement>('[data-status]');
  if (!found) return;
  const root: HTMLElement = found;
  const S = JSON.parse(root.dataset.labels ?? '{}') as Labels;
  const locale = root.dataset.lang === 'ar' ? 'ar-u-nu-latn' : 'en';
  const ghUser = root.dataset.github ?? '';
  const cfHandle = root.dataset.codeforces ?? '';
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
  const nf = new Intl.NumberFormat(locale);
  const df = new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric' });
  const updatedLine = document.querySelector<HTMLElement>('[data-st-updated]');
  const modeBtn = document.querySelector<HTMLElement>('[data-st-mode]');
  const toast = document.querySelector<HTMLElement>('[data-st-toast]');

  const ago = (time: number): string => {
    const s = (time - Date.now()) / 1000;
    const a = Math.abs(s);
    if (a < 60) return rtf.format(0, 'second');
    if (a < 3600) return rtf.format(Math.round(s / 60), 'minute');
    if (a < 86400) return rtf.format(Math.round(s / 3600), 'hour');
    if (a < 86400 * 30) return rtf.format(Math.round(s / 86400), 'day');
    if (a < 86400 * 365) return rtf.format(Math.round(s / (86400 * 30)), 'month');
    return rtf.format(Math.round(s / (86400 * 365)), 'year');
  };
  const rankName = (r: string | null): string => (r ? ((S.ranks as Record<string, string>)[r] ?? r) : '');
  const verdictName = (v: string): string =>
    (S.verdicts as Record<string, string>)[v] ?? v.toLowerCase().replace(/_/g, ' ');

  /* ------------------------------ small pieces ------------------------------ */

  const num = (n: number | string, cls = 'mono'): HTMLElement =>
    h('span', { class: cls, 'data-scramble': '' }, typeof n === 'number' ? nf.format(n) : n);

  const handleLink = (href: string, text: string): HTMLElement => h('a', { class: 'st-handle mono', href }, text);

  const prItem = (p: Pr): HTMLElement =>
    h(
      'li',
      {},
      h('a', { href: p.url, class: 'st-pr-link' }, h('span', { class: 'mono' }, p.repo), ' ', h('span', { class: 'mono st-dimlink' }, `#${p.number}`)),
      h('span', { class: 'st-title', dir: 'auto' }, p.title),
      h(
        'span',
        { class: 'small dim' },
        p.merged !== null ? fill(S.merged, { t: ago(p.merged) }) : fill(S.opened, { t: ago(p.created) }),
        p.draft ? ` · ${S.draft}` : '',
      ),
    );

  const prList = (prs: Pr[]): HTMLElement =>
    prs.length ? h('ul', { class: 'st-list' }, ...prs.map(prItem)) : h('p', { class: 'dim small' }, S.none);

  const h3 = (text: string, count?: number): HTMLElement =>
    h('h3', { class: 'st-h3' }, text, count !== undefined ? ' ' : '', count !== undefined ? num(count, 'mono dim') : null);

  const strip = (times: number[], coveredFrom: number | null, label: string): HTMLElement => {
    const counts = new Array<number>(DAYS).fill(0);
    const tomorrow = new Date();
    tomorrow.setHours(24, 0, 0, 0);
    const end = tomorrow.getTime();
    for (const t of times) {
      const back = Math.floor((end - t) / DAY);
      if (back >= 0 && back < DAYS) counts[DAYS - 1 - back] = (counts[DAYS - 1 - back] as number) + 1;
    }
    const active = counts.filter((c) => c > 0).length;
    const row = h('div', { class: 'st-strip', role: 'img', 'aria-label': `${label}: ${active}/${DAYS}` });
    row.style.gridTemplateColumns = `repeat(${DAYS}, 1fr)`;
    counts.forEach((c, i) => {
      const dayEnd = end - (DAYS - 1 - i) * DAY;
      const unknown = c === 0 && coveredFrom !== null && dayEnd < coveredFrom;
      const level = unknown ? 'x' : c === 0 ? '0' : c <= 2 ? '1' : c <= 5 ? '2' : '3';
      row.append(h('span', { class: 'st-day', 'data-l': level, title: `${df.format(dayEnd - DAY / 2)} · ${c}` }));
    });
    return row;
  };

  const spark = (history: { rating: number }[]): SVGSVGElement | null => {
    if (history.length < 2) return null;
    const ns = 'http://www.w3.org/2000/svg';
    const W = 240;
    const H = 64;
    const P = 5;
    const vals = history.map((p) => p.rating);
    const lo = Math.min(...vals);
    const hi = Math.max(...vals);
    const x = (i: number): number => P + (i / (vals.length - 1)) * (W - 2 * P);
    const y = (v: number): number => H - P - ((v - lo) / Math.max(1, hi - lo)) * (H - 2 * P);
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('class', 'st-spark');
    svg.setAttribute('aria-hidden', 'true');
    const line = document.createElementNS(ns, 'polyline');
    line.setAttribute('points', vals.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' '));
    svg.append(line);
    vals.forEach((v, i) => {
      const c = document.createElementNS(ns, 'circle');
      c.setAttribute('cx', x(i).toFixed(1));
      c.setAttribute('cy', y(v).toFixed(1));
      c.setAttribute('r', i === vals.length - 1 ? '3.2' : '1.8');
      if (i === vals.length - 1) c.setAttribute('class', 'st-spark-last');
      svg.append(c);
    });
    return svg;
  };

  const lastContest = (c: CodeforcesData): HTMLElement => {
    const lc = c.last;
    if (!lc) return h('p', { class: 'dim small' }, S.none);
    const delta = lc.newRating - lc.oldRating;
    return h(
      'div',
      { class: 'st-contest' },
      h('a', { href: lc.url }, lc.name),
      h(
        'p',
        { class: 'small dim st-contest-meta' },
        fill(S.place, { n: nf.format(lc.rank) }),
        ' · ',
        num(`${delta >= 0 ? '+' : '−'}${nf.format(Math.abs(delta))}`, 'mono st-delta'),
        ' ',
        h('span', { class: 'mono' }, `(${nf.format(lc.oldRating)} → ${nf.format(lc.newRating)})`),
        ' · ',
        ago(lc.time),
      ),
      h('p', { class: 'small dim st-solved-label' }, S.solvedIn),
      lc.solved.length
        ? h(
            'ul',
            { class: 'st-solved' },
            ...lc.solved.map((p) => h('li', {}, h('a', { href: p.url, class: 'mono', title: p.name, 'data-scramble': '' }, p.index))),
          )
        : h('p', { class: 'dim small' }, S.noneSolved),
    );
  };

  const submissions = (c: CodeforcesData): HTMLElement =>
    c.recent.length
      ? h(
          'ul',
          { class: 'st-list' },
          ...c.recent.map((s) =>
            h(
              'li',
              {},
              s.url
                ? h('a', { href: s.url, class: 'st-pr-link' }, h('span', { class: 'mono' }, s.problem), ' ', h('span', { dir: 'auto' }, s.name))
                : h('span', {}, h('span', { class: 'mono' }, s.problem), ' ', s.name),
              h(
                'span',
                { class: 'small dim' },
                h('span', { class: s.verdict === 'OK' ? 'st-ok' : '' }, verdictName(s.verdict)),
                ` · ${s.language} · ${ago(s.time)}`,
              ),
            ),
          ),
        )
      : h('p', { class: 'dim small' }, S.none);

  const failed = (site: string): HTMLElement =>
    h(
      'div',
      { class: 'st-failed' },
      h('p', { class: 'dim' }, fill(S.failed, { site })),
      (() => {
        const b = h('button', { type: 'button', class: 'st-btn' }, S.retry);
        b.addEventListener('click', () => refresh(true));
        return b;
      })(),
    );

  /* --------------------------------- Board --------------------------------- */

  const boardOverview = (g: Loaded<GithubData> | null, c: Loaded<CodeforcesData> | null, p: Loaded<Presence> | null): Node => {
    // Without the activity events, the newest PR date is not the last activity: leave it out.
    const lastG = g && !g.partial ? g.data.lastActive : null;
    const lastC = c?.data.times[0] ?? null;
    // Online / Away / Offline comes from the laptop's check-ins (GitHub and Codeforces can't say).
    const fresh = p !== null && Date.now() - p.data.seen < ONLINE_WITHIN;
    const state: 'online' | 'away' | 'offline' | null = !p ? null : !fresh ? 'offline' : p.data.idle >= AWAY_AFTER ? 'away' : 'online';
    const lastInput = p ? p.data.seen - p.data.idle * 1000 : 0;
    // Two lines, no separator dots: the status ("Online on my laptop now"), then the last times.
    const where = state === 'online' ? S.onLaptop : state ? fill(S.laptopSeen, { t: ago(lastInput) }) : '';
    const lasts: string[] = [];
    if (lastG) lasts.push(fill(S.lastGithub, { t: ago(lastG) }));
    if (lastC) lasts.push(fill(S.lastCodeforces, { t: ago(lastC) }));
    const frag = document.createDocumentFragment();
    frag.append(
      state
        ? h(
            'p',
            { class: 'st-summary' },
            h('span', { class: 'st-dot', 'data-state': state, 'aria-hidden': 'true' }),
            h('strong', {}, state === 'online' ? S.online : state === 'away' ? S.away : S.offline),
            h('span', { class: 'dim' }, where),
          )
        : '',
      // Indented under the status word only when that line is there.
      lasts.length ? h('p', { class: `st-lasts small dim${state ? ' st-lasts--under' : ''}` }, ...lasts.map((x) => h('span', {}, x))) : '',
      h(
        'div',
        { class: 'st-activity' },
        h('p', { class: 'small dim st-activity-title' }, fill(S.activity, { n: DAYS })),
        h('span', { class: 'st-row-label small' }, S.github),
        // Without the activity events, empty days are unknown, not quiet.
        g ? strip(g.data.times, g.partial ? Infinity : g.data.coveredFrom, S.github) : h('span', { class: 'dim small' }, '—'),
        h('span', { class: 'st-row-label small' }, S.codeforces),
        c ? strip(c.data.times, null, S.codeforces) : h('span', { class: 'dim small' }, '—'),
        h('span', {}),
        h('div', { class: 'st-axis small dim' }, h('span', {}, fill(S.daysAgo, { n: DAYS })), h('span', {}, S.today)),
      ),
    );
    return frag;
  };

  const boardGithub = (g: GithubData): Node => {
    const frag = document.createDocumentFragment();
    frag.append(
      h('div', { class: 'st-head' }, h('h2', { class: 'subhead' }, S.github), handleLink(`https://github.com/${g.user}`, `@${g.user}`)),
      h(
        'div',
        { class: 'st-cols' },
        h('div', {}, h3(S.openPrs, g.open.length), prList(g.open)),
        h(
          'div',
          {},
          h3(S.mergedPrs, g.merged.length),
          h('p', { class: 'small dim' }, fill(counted(S.mergedSummary, g.repos.length, locale), { n: nf.format(g.merged.length), r: nf.format(g.repos.length) })),
          h(
            'ul',
            { class: 'st-repos' },
            ...g.repos.map((r) => h('li', {}, h('a', { href: r.url, class: 'mono' }, r.repo), ' ', num(r.merged, 'mono dim'))),
          ),
          h3(S.latestMerged),
          prList(g.merged.slice(0, 3)),
        ),
      ),
    );
    return frag;
  };

  const boardCodeforces = (c: CodeforcesData): Node => {
    const frag = document.createDocumentFragment();
    frag.append(
      h('div', { class: 'st-head' }, h('h2', { class: 'subhead' }, S.codeforces), handleLink(`https://codeforces.com/profile/${c.handle}`, `@${c.handle}`)),
      h(
        'div',
        { class: 'st-cf-top' },
        h(
          'div',
          { class: 'st-rating' },
          h('span', { class: 'small dim' }, S.rating),
          c.rating !== null ? num(c.rating, 'mono st-big') : h('span', { class: 'st-big' }, S.unrated),
          h(
            'span',
            { class: 'small dim' },
            rankName(c.rank),
            c.maxRating !== null ? ` · ${S.maxRating} ${nf.format(c.maxRating)}` : '',
            ` · ${S.contests} ${nf.format(c.contests)}`,
          ),
        ),
        spark(c.history),
      ),
      h(
        'div',
        { class: 'st-cols' },
        h('div', {}, h3(S.lastContest), lastContest(c)),
        h('div', {}, h3(S.latestSubmissions), submissions(c)),
      ),
    );
    return frag;
  };

  /* --------------------------------- Cards --------------------------------- */

  const fig = (value: HTMLElement, label: string): HTMLElement =>
    h('div', { class: 'st-fig' }, value, h('span', { class: 'small dim' }, label));

  const cardGithub = (g: GithubData): Node => {
    const frag = document.createDocumentFragment();
    frag.append(
      h('div', { class: 'st-card-head' }, h('h2', { class: 'st-card-title' }, S.github), handleLink(`https://github.com/${g.user}`, `@${g.user}`)),
      h(
        'div',
        { class: 'st-figs' },
        fig(num(g.merged.length, 'mono st-fig-n'), S.mergedPrs),
        fig(num(g.repos.length, 'mono st-fig-n'), S.repos),
        fig(num(g.open.length, 'mono st-fig-n'), S.open),
      ),
      h3(S.latestMerged),
      prList(g.merged.slice(0, 3)),
      h3(S.mergedInto),
      h('p', { class: 'st-repo-line' }, ...g.repos.flatMap((r, i) => [i ? ' · ' : '', h('a', { href: r.url, class: 'mono', 'data-scramble': '' }, r.repo)])),
      h3(S.openPrs),
      prList(g.open),
    );
    return frag;
  };

  const cardCodeforces = (c: CodeforcesData): Node => {
    const frag = document.createDocumentFragment();
    frag.append(
      h('div', { class: 'st-card-head' }, h('h2', { class: 'st-card-title' }, S.codeforces), handleLink(`https://codeforces.com/profile/${c.handle}`, `@${c.handle}`)),
      h(
        'div',
        { class: 'st-figs' },
        fig(c.rating !== null ? num(c.rating, 'mono st-fig-n') : h('span', { class: 'st-fig-n' }, S.unrated), `${S.rating}${c.rank ? ` · ${rankName(c.rank)}` : ''}`),
        c.maxRating !== null ? fig(num(c.maxRating, 'mono st-fig-n'), S.maxRating) : null, // unrated: no max to show
        fig(num(c.contests, 'mono st-fig-n'), S.contests),
      ),
      h3(S.lastContest),
      lastContest(c),
      h3(S.latestSubmissions),
      submissions(c),
    );
    return frag;
  };

  /* ------------------------------ reveal regions ------------------------------ */

  const gens = new WeakMap<HTMLElement, number>();
  const skeletons = new WeakMap<HTMLElement, DotSkeleton>();

  async function play(region: HTMLElement, content: Promise<Node>, minDelay: number): Promise<void> {
    const gen = (gens.get(region) ?? 0) + 1;
    gens.set(region, gen);
    const body = region.querySelector<HTMLElement>('[data-body]');
    const tpl = region.querySelector<HTMLTemplateElement>('template[data-skel]');
    if (!body || !tpl) return;
    skeletons.get(region)?.stop();
    body.classList.remove('st-in');
    body.replaceChildren(tpl.content.cloneNode(true));
    region.setAttribute('aria-busy', 'true');
    const sk = new DotSkeleton(region);
    skeletons.set(region, sk);
    sk.start();
    const [node] = await Promise.all([content, wait(minDelay)]);
    if (gens.get(region) !== gen) return;
    body.replaceChildren(node);
    [...body.children].forEach((child, i) => (child as HTMLElement).style.setProperty('--i', String(i)));
    body.classList.add('st-in');
    region.removeAttribute('aria-busy');
    body.querySelectorAll<HTMLElement>('[data-scramble]').forEach((n, i) => setTimeout(() => scramble(n), 120 + i * 70));
    await sk.dissolve(800);
  }

  /* ------------------------------- data + layout ------------------------------- */

  let gh: Promise<Loaded<GithubData> | null> = Promise.resolve(null);
  let cf: Promise<Loaded<CodeforcesData> | null> = Promise.resolve(null);
  let presence: Promise<Loaded<Presence> | null> = Promise.resolve(null);
  const gist = root.dataset.presence ?? '';

  const region = (name: string): HTMLElement | null => root.querySelector<HTMLElement>(`[data-region="${name}"]`);

  const ghNode = (render: (g: GithubData) => Node): Promise<Node> => gh.then((g) => (g ? render(g.data) : failed(S.github)));
  const cfNode = (render: (c: CodeforcesData) => Node): Promise<Node> =>
    cf.then((c) => (c ? render(c.data) : failed(S.codeforces)));

  function showUpdated(loading = true): void {
    if (!updatedLine) return;
    if (loading) updatedLine.textContent = S.loading;
    void Promise.all([gh, cf]).then(([g, c]) => {
      const got = [g, c].filter((x): x is Loaded<GithubData> | Loaded<CodeforcesData> => x !== null);
      if (!got.length) {
        updatedLine.textContent = '';
        return;
      }
      const oldest = Math.min(...got.map((x) => x.at));
      const label = got.some((x) => x.stale) ? S.stale : g?.partial ? S.partial : S.updated;
      updatedLine.textContent = fill(label, { t: ago(oldest) });
    });
  }

  let current: 'board' | 'cards' = new URLSearchParams(location.search).get('layout') === 'cards' ? 'cards' : 'board';

  function playLayout(): void {
    if (current === 'board') {
      const o = region('board-overview');
      const g = region('board-github');
      const c = region('board-codeforces');
      if (o) void play(o, Promise.all([gh, cf, presence]).then(([a, b, p]) => boardOverview(a, b, p)), 0);
      if (g) void play(g, ghNode(boardGithub), 0);
      if (c) void play(c, cfNode(boardCodeforces), 0);
    } else {
      const g = region('card-github');
      const c = region('card-codeforces');
      if (g) void play(g, ghNode(cardGithub), CARDS_DELAY);
      if (c) void play(c, cfNode(cardCodeforces), CARDS_DELAY + 350);
    }
  }

  function showLayout(): void {
    root.querySelectorAll<HTMLElement>('[data-layout]').forEach((l) => (l.hidden = l.dataset.layout !== current));
    modeBtn?.querySelectorAll<HTMLElement>('[data-dot]').forEach((d) => d.setAttribute('data-on', String(d.dataset.dot === current)));
    modeBtn?.setAttribute('aria-label', `${S.layout}: ${current === 'cards' ? S.layoutCards : S.layoutBoard}`);
    const url = new URL(location.href);
    if (current === 'cards') url.searchParams.set('layout', 'cards');
    else url.searchParams.delete('layout');
    history.replaceState(null, '', url);
    playLayout();
  }

  function refresh(force: boolean): void {
    gh = loadGithub(ghUser, force);
    cf = loadCodeforces(cfHandle, force);
    presence = gist ? loadPresence(gist, force) : Promise.resolve(null);
    showUpdated();
    playLayout();
  }

  // Mode: one button that switches Board <-> Cards, then a faint note to its right names the mode.
  let toastTimer = 0;
  modeBtn?.addEventListener('click', () => {
    current = current === 'cards' ? 'board' : 'cards';
    showLayout();
    if (!toast) return;
    toast.textContent = current === 'cards' ? S.layoutCards : S.layoutBoard;
    toast.setAttribute('data-show', '');
    clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.removeAttribute('data-show'), 1600);
  });
  document.querySelector('[data-st-refresh]')?.addEventListener('click', () => refresh(true));

  gh = loadGithub(ghUser);
  cf = loadCodeforces(cfHandle);
  presence = gist ? loadPresence(gist) : Promise.resolve(null);
  showUpdated();
  showLayout();
  setInterval(() => showUpdated(false), 30000); // keep "updated x ago" true while the page is open
}
