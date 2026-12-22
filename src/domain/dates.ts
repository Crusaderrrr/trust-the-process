// Calendar dates are local-time `YYYY-MM-DD` strings. Never derive them from toISOString():
// that is the UTC date and is wrong around midnight.

const pad = (n: number) => String(n).padStart(2, '0');

export function toLocalDate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function today(): string {
  return toLocalDate(new Date());
}

/** Local midnight of a `YYYY-MM-DD` string (`new Date('YYYY-MM-DD')` would be UTC midnight). */
export function parseLocalDate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y!, m! - 1, d!);
}

export function addDays(s: string, days: number): string {
  const d = parseLocalDate(s);
  d.setDate(d.getDate() + days);
  return toLocalDate(d);
}

/** ISO weekday: 1 = Monday … 7 = Sunday (JS getDay() is 0 = Sunday). */
export function isoWeekday(s: string): number {
  return parseLocalDate(s).getDay() || 7;
}

/** Inclusive dates; an empty `from` means no start (it sorts before every ISO date). */
export type Period = { from: string; to: string };

/** Days from `from` to `to`, both counted. */
export function dayCount(from: string, to: string): number {
  // rounded: a daylight saving change makes a day 23 or 25 hours long
  return Math.round((parseLocalDate(to).getTime() - parseLocalDate(from).getTime()) / 86_400_000) + 1;
}

/** `YYYY-MM` of a date. */
export const monthOf = (s: string) => s.slice(0, 7);

/** The month `n` months from a `YYYY-MM` one. */
export function addMonths(month: string, n: number): string {
  const d = parseLocalDate(`${month}-01`);
  d.setMonth(d.getMonth() + n);
  return monthOf(toLocalDate(d));
}

/** First and last day of a `YYYY-MM` month. */
export function monthRange(month: string): Period {
  return { from: `${month}-01`, to: addDays(`${addMonths(month, 1)}-01`, -1) };
}
