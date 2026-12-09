import { addDays, isoWeekday, toLocalDate } from './dates';
import { templateColor } from './templates';

export type DayStatus = 'done' | 'rest';

// A day cell shows the mood as a dot at the top and the templates used as a strip at the bottom:
// different shapes, so both can be shown at once without being mistaken for each other.

/** Most segments one day's template strip has. */
export const MAX_STRIP = 3;

/**
 * Colours of a day's template strip: one segment per workout that used a template, in workout
 * order (workouts without one add none); at most MAX_STRIP.
 */
export function templateStrip(workouts: { templateId: string | null }[], colors: Record<string, string> = {}): string[] {
  return workouts
    .filter((w) => w.templateId)
    .slice(0, MAX_STRIP)
    .map((w) => templateColor(w.templateId, colors));
}

/**
 * Templates used in a period, once each, in the order first used. `title` is the first such
 * workout's title, a name to show for a template that no longer exists.
 */
export function usedTemplates(
  days: { workouts: { templateId: string | null; title: string }[] }[],
): { id: string; title: string }[] {
  const seen = new Map<string, string>();
  for (const { workouts } of days) {
    for (const { templateId, title } of workouts) if (templateId && !seen.has(templateId)) seen.set(templateId, title);
  }
  return [...seen].map(([id, title]) => ({ id, title }));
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
