import type { WorkoutDetail } from './workoutDoc';

/** The latest note left on an exercise in a finished workout, shown as a hint the next time. */
export type LastNote = { exerciseId: number; date: string; startedAt: string; note: string };

type Stamp = Pick<LastNote, 'date' | 'startedAt'>;
const isBefore = (a: Stamp, b: Stamp) => a.date < b.date || (a.date === b.date && a.startedAt < b.startedAt);

/** The note to hint at in a workout; none if it was left in that workout or a later one. */
export const pickNote = (entries: LastNote[], exerciseId: number, w: Stamp): string | undefined =>
  entries.find((e) => e.exerciseId === exerciseId && isBefore(e, w))?.note;

/** Folds a finished workout into the entries, so the next workout offline already sees its notes. */
export function withFinishedNotes(entries: LastNote[], w: WorkoutDetail): LastNote[] {
  if (!w.finishedAt) return entries;
  // This workout's own notes are replaced, so one cleared in an edit goes away.
  const out = entries.filter((x) => x.startedAt !== w.startedAt);
  for (const e of w.exercises) {
    if (!e.note) continue;
    const i = out.findIndex((x) => x.exerciseId === e.exerciseId);
    const entry = { exerciseId: e.exerciseId, date: w.date, startedAt: w.startedAt, note: e.note };
    if (i < 0) out.push(entry);
    else if (isBefore(out[i]!, w)) out[i] = entry;
  }
  return out;
}
