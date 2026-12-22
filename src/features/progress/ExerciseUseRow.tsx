import { Link } from 'react-router';
import ExerciseThumb from '../../components/ExerciseThumb';
import Icon from '../../components/Icon';
import { tn } from '../../i18n';
import { exerciseName } from '../../repositories/exerciseNames';
import type { Exercise } from '../../repositories/exercises';

/** One exercise with the number of workouts it was done in; opens its page. */
export default function ExerciseUseRow({ exercise, workouts }: { exercise: Exercise; workouts: number }) {
  return (
    <li>
      <Link to={`/exercises/${exercise.id}`} className="flex items-center gap-3 px-3 py-2.5 active:bg-white/[0.08]">
        <ExerciseThumb image={exercise.image} muscleGroup={exercise.muscleGroup} size={44} />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{exerciseName(exercise.name)}</span>
          <span className="text-sm text-neutral-400">{tn(workouts, 'history.workouts')}</span>
        </span>
        <Icon name="chevronRight" className="h-5 w-5 text-neutral-600" />
      </Link>
    </li>
  );
}
