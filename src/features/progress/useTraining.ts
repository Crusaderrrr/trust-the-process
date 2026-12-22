import { prCountByWorkout } from '../../domain/progress';
import { useDbQuery } from '../../hooks/useDbQuery';
import { sessionsByExercise } from '../../repositories/progress';
import { listHistory } from '../../repositories/workouts';

/** Every finished workout (newest first), the sessions per exercise and the PRs of each workout. */
export function useTraining() {
  return useDbQuery(async () => {
    const [history, sessions] = await Promise.all([listHistory(), sessionsByExercise()]);
    return { history, sessions, prs: prCountByWorkout([...sessions.values()]) };
  }, [], { key: 'training' });
}
