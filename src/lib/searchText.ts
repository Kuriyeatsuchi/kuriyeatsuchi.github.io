/**
 * Text as the Library search compares it: lower case, and for Arabic the spellings people type
 * interchangeably count as one (أ إ آ as ا, ة as ه, ى as ي), without vowel marks. Arabic digits
 * (٢٠٢٦) match 2026. Used on both the entries and what the visitor types.
 */
export function searchText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640\u200B-\u200F\u2060\u2066-\u2069]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));
}
