/**
 * Background art for each theme (dark mode only). The pieces are ASCII Magic's (MIT, see
 * public/ascii/LICENSE), self-hosted in public/ascii/pieces/, with a still preview of each in
 * public/ascii/thumbs/. The first piece of each theme is its default. Names are the pieces' own titles.
 * Chosen by Yousef, 2026-12-03.
 */
export const themeKeys = ['default', 'frost', 'aurora', 'ember'] as const;
export type ThemeKey = (typeof themeKeys)[number];

export interface Backdrop {
  slug: string;
  name: string;
}

export const backdrops: Record<ThemeKey, readonly Backdrop[]> = {
  default: [
    { slug: 'summit-cloud-sea', name: 'Summit Above Clouds' },
    { slug: 'desert-buttes-road', name: 'Desert Buttes Road' },
    { slug: 'slot-canyon-light', name: 'Slot Canyon Light' },
    // Unsplash License, not MIT: photo by César Couto (see public/ascii/NOTICE).
    { slug: 'ocean-sunset', name: 'Ocean Sunset' },
    { slug: 'autumn-forest', name: 'Autumn Forest' },
  ],
  frost: [
    { slug: 'cliff-lighthouse-night', name: 'Cliff Lighthouse Night' },
    { slug: 'desert-camp-milky-way', name: 'Desert Camp Milky Way' },
    { slug: 'glacier-calving-front', name: 'Glacier Calving Front' },
  ],
  aurora: [
    { slug: 'aurora-cabin-snowfall', name: 'Aurora Cabin Snowfall' },
    { slug: 'rainforest-falls-mist', name: 'Rainforest Falls Mist' },
    { slug: 'redwood-forest-light', name: 'Redwood Forest Light' },
  ],
  ember: [
    { slug: 'petra-rose-treasury', name: 'Rose Cliff Treasury' },
    { slug: 'mars-colony', name: 'Mars Colony' },
    { slug: 'grand-canyon-rim', name: 'Grand Canyon Rim' },
  ],
};
