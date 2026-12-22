import { useDbQuery } from '../../hooks/useDbQuery';
import { listExercises, type Exercise } from '../../repositories/exercises';

/** Every exercise by id, archived ones too: they stay in the history. */
export function useExerciseMap(): Map<number, Exercise> | undefined {
  return useDbQuery(async () => {
    const lists = await Promise.all([listExercises(false), listExercises(true)]);
    return new Map(lists.flat().map((e) => [e.id, e]));
  }, [], { key: 'exercise-map' });
}
