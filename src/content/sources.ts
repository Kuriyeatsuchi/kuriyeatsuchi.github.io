/**
 * Pages that back up an achievement: official results, news about the results, and background on
 * the event. Shown as links under the achievement in both languages. Keys match the Library's slugs.
 * Most cover the whole event rather than naming Yousef, so the labels say what each link is.
 */
import type { Lang } from './i18n';

export type SourceKind = 'official' | 'results' | 'background';

export interface Source {
  kind: SourceKind;
  name: Record<Lang, string>;
  href: string;
  /** The language the page is written in. */
  lang: Lang;
}

const saudiGazette = { en: 'Saudi Gazette', ar: 'سعودي جازيت' };

export const sources = {
  'waicy-2026': [
    { kind: 'official', name: { en: 'WAICY', ar: 'WAICY' }, href: 'https://www.waicy.org/waicy-2026/#winner', lang: 'en' },
    {
      kind: 'results',
      name: saudiGazette,
      href: 'https://saudigazette.com.sa/article/666839/saudi-arabia/saudi-arabia-tops-global-youth-ai-competition-for-fourth-consecutive-year-with-31-awards',
      lang: 'en',
    },
  ],
  'hcgcc-2026': [
    { kind: 'official', name: { en: 'HCGCC', ar: 'HCGCC' }, href: 'https://www.casecomp.org/winning-teams-2026', lang: 'en' },
  ],
  'nsmo-2026': [{ kind: 'results', name: { en: 'Sabq', ar: 'سبق' }, href: 'https://sabq.org/article/GjEG_hN', lang: 'ar' }],
  'spring-camp-2025': [
    {
      kind: 'results',
      name: { en: 'Al-Madina', ar: 'المدينة' },
      href: 'https://www.al-madina.com/article/931017/%D9%85%D8%AD%D9%84%D9%8A%D8%A7%D8%AA/%D9%85%D9%88%D9%87%D8%A8%D8%A9-%D8%AA%D8%AE%D8%AA%D8%AA%D9%85-%D9%85%D9%84%D8%AA%D9%82%D9%8A%D9%8A-%D8%A7%D9%84%D8%B1%D8%A8%D9%8A%D8%B9-%D9%88%D8%A7%D9%84%D9%81%D9%84%D9%83-%D9%88%D8%A7%D9%84%D9%81%D8%B6%D8%A7%D8%A1-%D8%A7%D9%84%D8%A3%D8%B3%D8%A7%D8%B3%D9%8A',
      lang: 'ar',
    },
  ],
  'athka-2024': [
    {
      kind: 'results',
      name: { en: 'Arab News', ar: 'عرب نيوز' },
      href: 'https://www.arabnews.com/saudi-arabia/70-saudi-students-win-medals-at-tech-olympiad-2500346',
      lang: 'en',
    },
    {
      kind: 'results',
      name: { en: 'Ministry of Education', ar: 'وزارة التعليم' },
      href: 'https://moe.gov.sa/ar/updates-and-media/updates/news1-27042024',
      lang: 'ar',
    },
    {
      kind: 'background',
      name: saudiGazette,
      href: 'https://saudigazette.com.sa/article/638575/SAUDI-ARABIA/Over-260000-students-enrolled-in-ATHKA-Olympiad-mdash-the-largest-number-nbspin-Saudi-history',
      lang: 'en',
    },
  ],
} satisfies Record<string, readonly Source[]>;

export type SourceKey = keyof typeof sources;

const KINDS: readonly SourceKind[] = ['official', 'results', 'background'];

/** An achievement's links grouped by kind; within a kind, pages in the reader's language come first. */
export function sourceGroups(key: SourceKey, lang: Lang): { kind: SourceKind; links: Source[] }[] {
  const all: readonly Source[] = sources[key];
  return KINDS.map((kind) => ({
    kind,
    links: all.filter((s) => s.kind === kind).sort((a, b) => Number(b.lang === lang) - Number(a.lang === lang)),
  })).filter((g) => g.links.length > 0);
}
