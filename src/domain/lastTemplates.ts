import type { WorkoutDetail } from './workoutDoc';

/** The exercises of the latest finished workout started from a template, in order. `id`: the workout exercise's. */
export type LastTemplate = {
  templateId: string;
  workoutId: string;
  date: string;
  startedAt: string;
  exercises: { id: string; exerciseId: number }[];
};

/** Folds a finished workout into the entries, so the next one from its template can repeat it offline. */
export function withFinishedTemplate(entries: LastTemplate[], w: WorkoutDetail): LastTemplate[] {
  if (!w.finishedAt || !w.templateId) return entries;
  const old = entries.find((e) => e.templateId === w.templateId);
  const later = old && old.workoutId !== w.id && (old.date > w.date || (old.date === w.date && old.startedAt > w.startedAt));
  if (later) return entries;
  return [
    ...entries.filter((e) => e !== old),
    {
      templateId: w.templateId,
      workoutId: w.id,
      date: w.date,
      startedAt: w.startedAt,
      exercises: w.exercises.map((e) => ({ id: e.id, exerciseId: e.exerciseId })),
    },
  ];
}
