/**
 * Labels that change with a count ("2 certificates", "11 repos").
 *
 * How it works, in plain English: a counted label is either one string (English uses the same
 * wording for every count) or a set of wordings, one per plural form. Arabic has six forms:
 * zero, one, two, few (3–10), many (11–99) and other (100, 1,000, …). The browser's
 * Intl.PluralRules says which form a number takes; a form that is missing falls back to "other".
 */

export type Counted = string | ({ other: string } & Partial<Record<'zero' | 'one' | 'two' | 'few' | 'many', string>>);

/** The wording of `label` for the count `n` in `lang` ('en' or 'ar'). */
export function counted(label: Counted, n: number, lang: string): string {
  if (typeof label === 'string') return label;
  return label[new Intl.PluralRules(lang).select(n)] ?? label.other;
}
