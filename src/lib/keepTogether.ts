/** Keeps "X-ray" on one line: an invisible word joiner after the hyphen stops the break "X-" / "ray". */
export const keepTogether = (text: string): string => text.replace(/X-ray/g, 'X-\u2060ray');
