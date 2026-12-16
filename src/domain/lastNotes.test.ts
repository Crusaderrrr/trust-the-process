import { describe, expect, it } from 'vitest';
import { pickNote, withFinishedNotes, type LastNote } from './lastNotes';
import { addExercises, newWorkout, setExerciseNote, type ExerciseInfo } from './workoutDoc';

const bench: ExerciseInfo = { id: 1, name: 'Bench', muscleGroup: 'chest', image: null, restSeconds: 120, restCustom: 0, grips: null, isCardio: 0 };
const at = (date: string) => ({ date, startedAt: `${date}T17:00:00.000Z` });
const entry = (date: string, note: string, exerciseId = 1): LastNote => ({ exerciseId, ...at(date), note });
const workout = (date: string, note: string, finished = true) => {
  const w = addExercises(newWorkout('w', new Date(at(date).startedAt), date), [
    { weId: 'we', setIds: ['s'], exercise: bench, grip: null, previous: [] },
  ]);
  return { ...setExerciseNote(w, 'we', note), finishedAt: finished ? `${date}T18:00:00.000Z` : null };
};

describe('pickNote', () => {
  it('gives the note of that exercise from an earlier workout only', () => {
    const entries = [entry('2026-09-01', 'seat 4'), entry('2026-09-01', 'other', 2)];
    expect(pickNote(entries, 1, at('2026-09-08'))).toBe('seat 4');
    expect(pickNote(entries, 1, at('2026-09-01'))).toBeUndefined();
    expect(pickNote(entries, 1, at('2026-08-01'))).toBeUndefined();
    expect(pickNote(entries, 3, at('2026-09-08'))).toBeUndefined();
  });
});

describe('withFinishedNotes', () => {
  it('remembers a newer note and leaves other exercises alone', () => {
    const other = entry('2026-09-01', 'other', 2);
    expect(withFinishedNotes([], workout('2026-09-08', 'seat 5'))).toEqual([entry('2026-09-08', 'seat 5')]);
    expect(withFinishedNotes([entry('2026-09-01', 'seat 4'), other], workout('2026-09-08', 'seat 5'))).toEqual([
      entry('2026-09-08', 'seat 5'),
      other,
    ]);
  });
  it('keeps the old note when the new workout has none, or is older, or is not finished', () => {
    const entries = [entry('2026-09-01', 'seat 4')];
    expect(withFinishedNotes(entries, workout('2026-09-08', ''))).toEqual(entries);
    expect(withFinishedNotes(entries, workout('2026-08-01', 'seat 3'))).toEqual(entries);
    expect(withFinishedNotes(entries, workout('2026-09-08', 'seat 5', false))).toEqual(entries);
  });
  it('drops a note cleared by editing its workout', () => {
    expect(withFinishedNotes([entry('2026-09-01', 'seat 4')], workout('2026-09-01', ''))).toEqual([]);
  });
});
