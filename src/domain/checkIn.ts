// Optional mood marks: a rating after a workout (with what influenced it).

export const RATINGS = ['good', 'okay', 'bad'] as const;
export type Rating = (typeof RATINGS)[number];
/** Work on dark and light backgrounds. */
export const RATING_COLOR: Record<Rating, string> = { good: '#22C55E', okay: '#F59E0B', bad: '#EF4444' };

export const FEELINGS = [
  'poor_sleep',
  'slept_well',
  'ate_badly',
  'ate_well',
  'bad_mood',
  'good_mood',
  'stressed',
  'low_energy',
  'felt_strong',
] as const;
export type Feeling = (typeof FEELINGS)[number];
// Display names: i18n keys `rating.<rating>`, `feeling.<feeling>`.
