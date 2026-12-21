import { describe, expect, it } from 'vitest';
import { withFinishedTemplate, type LastTemplate } from './lastTemplates';
import { addExercises, newWorkout, type ExerciseInfo } from './workoutDoc';

const bench: ExerciseInfo = { id: 1, name: 'Bench', muscleGroup: 'chest', image: null, restSeconds: 120, restCustom: 0, grips: null, isCardio: 0 };
const workout = (id: string, date: string, over: { templateId?: string | null; finishedAt?: string | null } = {}) => ({
  ...addExercises(newWorkout(id, new Date(`${date}T17:00:00.000Z`), date), [
    { weId: `${id}-we`, setIds: ['s'], exercise: bench, grip: null, previous: [] },
  ]),
  templateId: 'upper',
  finishedAt: `${date}T18:00:00.000Z`,
  ...over,
});
const entry = (id: string, date: string, templateId = 'upper'): LastTemplate => ({
  templateId,
  workoutId: id,
  date,
  startedAt: `${date}T17:00:00.000Z`,
  exercises: [{ id: `${id}-we`, exerciseId: 1 }],
});

describe('withFinishedTemplate', () => {
  it('replaces the entry of its template only', () => {
    const lower = entry('l', '2026-09-01', 'lower');
    expect(withFinishedTemplate([entry('a', '2026-09-01'), lower], workout('b', '2026-09-08'))).toEqual([lower, entry('b', '2026-09-08')]);
  });
  it('keeps the entry when the workout is older, unfinished or has no template', () => {
    const entries = [entry('a', '2026-09-01')];
    expect(withFinishedTemplate(entries, workout('b', '2026-08-01'))).toEqual(entries);
    expect(withFinishedTemplate(entries, workout('b', '2026-09-08', { finishedAt: null }))).toEqual(entries);
    expect(withFinishedTemplate(entries, workout('b', '2026-09-08', { templateId: null }))).toEqual(entries);
  });
  it('takes a new version of the same workout, even moved to an earlier date', () => {
    expect(withFinishedTemplate([entry('a', '2026-09-08')], workout('a', '2026-09-01'))).toEqual([entry('a', '2026-09-01')]);
  });
});
