import { addDays, isoWeekday, toLocalDate } from './dates';
import { RATING_COLOR, type Rating } from './checkIn';
import { templateColor } from './templates';

export type DayStatus = 'done' | 'rest';

/** What a calendar day's dot shows: the day's mood, or the template of each workout. */
export type DotMode = 'mood' | 'template';

/** Most dots one day cell shows in template mode. */
export const MAX_DOTS = 3;

/**
 * Colours of a day's dots. Mood: one dot for the day's mood, if it has one. Template: one dot per
 * workout that used a template, in workout order (workouts without one get none); at most MAX_DOTS.
 */
export function dayDots(
  day: { mood: Rating | null; workouts: { templateId: string | null }[] },
  mode: DotMode,
  colors: Record<string, string> = {},
): string[] {
  if (mode === 'mood') return day.mood ? [RATING_COLOR[day.mood]] : [];
  return day.workouts
    .filter((w) => w.templateId)
    .slice(0, MAX_DOTS)
    .map((w) => templateColor(w.templateId, colors));
}

/** Inclusive list of dates from → to. */
export function datesBetween(from: string, to: string): string[] {
  const out: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d);
  return out;
}

/** Month grid, Monday-first; null cells pad the first week. */
export function monthGrid(year: number, month0: number): (string | null)[] {
  const first = toLocalDate(new Date(year, month0, 1));
  const last = toLocalDate(new Date(year, month0 + 1, 0));
  const pad: null[] = Array(isoWeekday(first) - 1).fill(null);
  return [...pad, ...datesBetween(first, last)];
}
