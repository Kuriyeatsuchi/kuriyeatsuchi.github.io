/**
 * Live data for /status, fetched in the visitor's browser from the public GitHub and Codeforces
 * APIs (both allow it: Access-Control-Allow-Origin: *). No keys, no server.
 *
 * - GitHub: one search for Yousef's pull requests to other people's repos (his own repos are left
 *   out, so this is open-source work only), and up to 3 pages of his public events (GitHub keeps
 *   the last 90 days, at most 300 events) for "last active" and the activity strip. That feed can
 *   run days late, so one search for his latest commits fills in whatever is newer than its last event.
 * - Codeforces: user.info (rating), user.rating (contest history) and user.status (latest
 *   submissions), one after another so Codeforces' call limit is never hit. If the last contest is
 *   older than the submissions fetched, one more call (contest.status) finds what he solved in it.
 *
 * GitHub and Codeforces are kept in localStorage for 5 minutes and the laptop status for 1, so moving around the site doesn't refetch.
 * If a fetch fails, the last saved copy is shown with its time; if there is none, the page says
 * it couldn't reach that site.
 */

export interface Pr {
  repo: string;
  number: number;
  title: string;
  url: string;
  created: number;
  merged: number | null;
  open: boolean;
  draft: boolean;
}

export interface RepoCount {
  repo: string;
  url: string;
  merged: number;
  last: number;
}

export interface GithubData {
  user: string;
  open: Pr[];
  merged: Pr[];
  repos: RepoCount[];
  lastActive: number | null;
  /** Times of public activity (events, PRs opened, PRs merged), newest first. */
  times: number[];
  /** Events only reach back this far (GitHub's 300-event cap); null when the whole window is covered. */
  coveredFrom: number | null;
}

export interface CfSubmission {
  id: number;
  problem: string; // e.g. "1703A"
  name: string;
  verdict: string;
  language: string;
  time: number;
  url: string | null;
}

export interface CfContest {
  id: number;
  name: string;
  rank: number;
  oldRating: number;
  newRating: number;
  time: number;
  url: string;
  solved: { index: string; name: string; url: string }[];
}

export interface CodeforcesData {
  handle: string;
  rating: number | null;
  maxRating: number | null;
  rank: string | null;
  contests: number;
  history: { time: number; rating: number }[];
  last: CfContest | null;
  recent: CfSubmission[];
  times: number[];
}

export interface Loaded<T> {
  data: T;
  at: number;
  /** True when the fetch failed and this is the saved copy. */
  stale: boolean;
  /** True when only part of it loaded (GitHub: the activity events failed; PRs and repos are live). */
  partial?: boolean;
}

const MAX_AGE = 5 * 60 * 1000;
const MAX_AGE_PRESENCE = 60 * 1000; // short, so Online / Offline stays true

async function getJson(url: string, ms = 12000): Promise<unknown> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), ms);
  try {
    const res = await fetch(url, { signal: ctl.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

function readSaved<T>(key: string): { at: number; data: T } | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as { at: number; data: T }) : null;
  } catch {
    return null;
  }
}

function save<T>(key: string, data: T, at: number): void {
  try {
    localStorage.setItem(key, JSON.stringify({ at, data }));
  } catch {
    /* storage full or blocked: still works, just refetches */
  }
}

/** A fetch that only partly worked: never saved, and shown only when there is no saved copy (or when
 *  the caller needs only the part that did load: `partialOk`). */
class PartialData<T> extends Error {
  constructor(readonly data: T) {
    super('partial data');
  }
}

async function cached<T>(
  key: string,
  force: boolean,
  load: () => Promise<T>,
  maxAge = MAX_AGE,
  partialOk = false,
): Promise<Loaded<T> | null> {
  const saved = readSaved<T>(key);
  if (!force && saved && Date.now() - saved.at < maxAge) return { data: saved.data, at: saved.at, stale: false };
  try {
    const data = await load();
    const at = Date.now();
    save(key, data, at);
    return { data, at, stale: false };
  } catch (err) {
    const partial = err instanceof PartialData ? { data: err.data as T, at: Date.now(), stale: false, partial: true } : null;
    if (saved && !(partial && partialOk)) return { data: saved.data, at: saved.at, stale: true };
    return partial;
  }
}

/* ---------------------------------- GitHub ---------------------------------- */

interface RawIssue {
  number: number;
  title: string;
  html_url: string;
  state: string;
  draft?: boolean;
  created_at: string;
  repository_url: string;
  pull_request?: { merged_at: string | null };
}

interface RawEvent {
  created_at: string;
}

interface RawCommit {
  commit: { author: { date: string } };
}

/** When the user's latest commits were written, in any public repo. Only commits he authored: a repo's
 *  "last push" time would also count the bot that updates his profile. Empty if the search fails. */
async function commitTimes(user: string): Promise<number[]> {
  try {
    const q = encodeURIComponent(`author:${user}`);
    const found = (await getJson(
      `https://api.github.com/search/commits?q=${q}&sort=author-date&order=desc&per_page=100`,
      6000,
    )) as { items?: RawCommit[] };
    return (found.items ?? []).map((i) => Date.parse(i.commit.author.date)).filter((t) => t <= Date.now());
  } catch {
    return [];
  }
}

async function loadGithubFresh(user: string): Promise<GithubData> {
  const commits = commitTimes(user); // runs alongside the other requests
  const q = encodeURIComponent(`author:${user} type:pr -user:${user}`);
  const search = (await getJson(
    `https://api.github.com/search/issues?q=${q}&sort=created&order=desc&per_page=100`,
  )) as { items?: RawIssue[] };
  const prs: Pr[] = (search.items ?? []).map((i) => {
    const merged = i.pull_request?.merged_at ?? null;
    return {
      repo: i.repository_url.split('/repos/')[1] ?? '',
      number: i.number,
      title: i.title,
      url: i.html_url,
      created: Date.parse(i.created_at),
      merged: merged ? Date.parse(merged) : null,
      open: i.state === 'open',
      draft: Boolean(i.draft),
    };
  });

  const events: number[] = [];
  let full = false;
  let eventsFailed = false;
  try {
    for (let page = 1; page <= 3; page++) {
      const list = (await getJson(`https://api.github.com/users/${user}/events/public?per_page=100&page=${page}`)) as RawEvent[];
      for (const e of list) events.push(Date.parse(e.created_at));
      full = list.length === 100 && page === 3;
      if (list.length < 100) break;
    }
  } catch {
    eventsFailed = true; // PRs alone still give a picture, but the saved copy is better
  }

  const coveredFrom = full && events.length ? Math.min(...events) : null;
  // Only commits newer than the feed's last event: the older ones are already in it as pushes.
  const lastEvent = Math.max(0, ...events);
  if (!eventsFailed) events.push(...(await commits).filter((t) => t > lastEvent));

  const open = prs.filter((p) => p.open).sort((a, b) => b.created - a.created);
  const merged = prs.filter((p) => p.merged !== null).sort((a, b) => (b.merged as number) - (a.merged as number));
  const byRepo = new Map<string, RepoCount>();
  for (const p of merged) {
    const r = byRepo.get(p.repo) ?? { repo: p.repo, url: `https://github.com/${p.repo}`, merged: 0, last: 0 };
    r.merged += 1;
    r.last = Math.max(r.last, p.merged as number);
    byRepo.set(p.repo, r);
  }
  const times = [...events, ...prs.map((p) => p.created), ...merged.map((p) => p.merged as number)].sort((a, b) => b - a);
  const data: GithubData = {
    user,
    open,
    merged,
    repos: [...byRepo.values()].sort((a, b) => b.last - a.last),
    lastActive: times[0] ?? null,
    times,
    coveredFrom,
  };
  if (eventsFailed) throw new PartialData(data);
  return data;
}

export function loadGithub(user: string, force = false): Promise<Loaded<GithubData> | null> {
  return cached(`status-v1-github-${user}`, force, () => loadGithubFresh(user));
}

/** For the pages that list only the pull requests (home, /formal): fresh ones are shown even when
 *  the activity events fail, instead of an older saved copy. */
export function loadGithubPrs(user: string): Promise<Loaded<GithubData> | null> {
  return cached(`status-v1-github-${user}`, false, () => loadGithubFresh(user), MAX_AGE, true);
}

/* -------------------------------- Codeforces -------------------------------- */

interface RawSubmission {
  id: number;
  contestId?: number;
  creationTimeSeconds: number;
  problem: { contestId?: number; index: string; name: string };
  author: { participantType: string };
  programmingLanguage: string;
  verdict?: string;
}

interface RawRatingChange {
  contestId: number;
  contestName: string;
  rank: number;
  oldRating: number;
  newRating: number;
  ratingUpdateTimeSeconds: number;
}

interface RawUser {
  rating?: number;
  maxRating?: number;
  rank?: string;
}

async function cf<T>(method: string): Promise<T> {
  const res = (await getJson(`https://codeforces.com/api/${method}`)) as { status: string; result: T };
  if (res.status !== 'OK') throw new Error('Codeforces API');
  return res.result;
}

const pause = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

const cfBase = (contestId: number): string =>
  contestId >= 100000 ? `https://codeforces.com/gym/${contestId}` : `https://codeforces.com/contest/${contestId}`;

async function loadCodeforcesFresh(handle: string): Promise<CodeforcesData> {
  const h = encodeURIComponent(handle);
  const [user] = await cf<RawUser[]>(`user.info?handles=${h}`);
  await pause(250);
  const changes = await cf<RawRatingChange[]>(`user.rating?handle=${h}`);
  await pause(250);
  const subs = await cf<RawSubmission[]>(`user.status?handle=${h}&from=1&count=500`);

  const toSub = (s: RawSubmission): CfSubmission => {
    const cid = s.contestId ?? s.problem.contestId;
    return {
      id: s.id,
      problem: `${s.problem.contestId ?? ''}${s.problem.index}`,
      name: s.problem.name,
      verdict: s.verdict ?? 'TESTING',
      language: s.programmingLanguage,
      time: s.creationTimeSeconds * 1000,
      url: cid ? `${cfBase(cid)}/submission/${s.id}` : null,
    };
  };

  let last: CfContest | null = null;
  const lc = changes[changes.length - 1];
  if (lc) {
    const oldest = subs[subs.length - 1];
    let inContest = subs.filter((s) => s.contestId === lc.contestId);
    if (subs.length === 500 && oldest && oldest.creationTimeSeconds > lc.ratingUpdateTimeSeconds - 6 * 3600) {
      await pause(250);
      inContest = await cf<RawSubmission[]>(`contest.status?contestId=${lc.contestId}&handle=${h}&from=1&count=200`);
    }
    const solved = new Map<string, { index: string; name: string; url: string }>();
    for (const s of [...inContest].reverse()) {
      const official = s.author.participantType === 'CONTESTANT' || s.author.participantType === 'OUT_OF_COMPETITION';
      if (official && s.verdict === 'OK' && !solved.has(s.problem.index)) {
        solved.set(s.problem.index, {
          index: s.problem.index,
          name: s.problem.name,
          url: `${cfBase(lc.contestId)}/submission/${s.id}`,
        });
      }
    }
    last = {
      id: lc.contestId,
      name: lc.contestName,
      rank: lc.rank,
      oldRating: lc.oldRating,
      newRating: lc.newRating,
      time: lc.ratingUpdateTimeSeconds * 1000,
      url: cfBase(lc.contestId),
      solved: [...solved.values()].sort((a, b) => a.index.localeCompare(b.index)),
    };
  }

  return {
    handle,
    rating: user?.rating ?? null,
    maxRating: user?.maxRating ?? null,
    rank: user?.rank ?? null,
    contests: changes.length,
    history: changes.map((c) => ({ time: c.ratingUpdateTimeSeconds * 1000, rating: c.newRating })),
    last,
    recent: subs.slice(0, 5).map(toSub),
    times: subs.map((s) => s.creationTimeSeconds * 1000),
  };
}

export function loadCodeforces(handle: string, force = false): Promise<Loaded<CodeforcesData> | null> {
  return cached(`status-v3-codeforces-${handle}`, force, () => loadCodeforcesFresh(handle));
}

/* ---------------------------------- Laptop ---------------------------------- */

/**
 * Yousef's laptop writes {"at": time, "idle": seconds since last keyboard/mouse input} to a secret
 * Gist every 7 minutes while it is awake (scripts/presence/). `seen` is GitHub's own updated_at, so a
 * wrong laptop clock can't fake it.
 */
export interface Presence {
  seen: number;
  idle: number;
}

async function loadPresenceFresh(gist: string): Promise<Presence> {
  const g = (await getJson(`https://api.github.com/gists/${gist}`)) as {
    updated_at: string;
    files?: Record<string, { content?: string }>;
  };
  const raw = JSON.parse(g.files?.['status.json']?.content ?? '{}') as { idle?: unknown };
  const idle = typeof raw.idle === 'number' && raw.idle >= 0 ? raw.idle : 0;
  return { seen: Date.parse(g.updated_at), idle };
}

export function loadPresence(gist: string, force = false): Promise<Loaded<Presence> | null> {
  return cached(`status-v1-presence-${gist}`, force, () => loadPresenceFresh(gist), MAX_AGE_PRESENCE);
}
