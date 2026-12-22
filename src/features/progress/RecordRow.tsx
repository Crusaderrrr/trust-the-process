import { Link } from 'react-router';
import ExerciseThumb from '../../components/ExerciseThumb';
import type { ExerciseRecord } from '../../domain/progress';
import { formatWeight } from '../../domain/sets';
import { t } from '../../i18n';
import { exerciseName } from '../../repositories/exerciseNames';
import type { Exercise } from '../../repositories/exercises';
import { formatDate } from '../history/HistoryScreen';

/** One record; opens the workout it was set in. */
export default function RecordRow({ record, exercise }: { record: ExerciseRecord; exercise: Exercise }) {
  return (
    <li>
      <Link to={`/history/${record.workoutId}`} className="flex items-center gap-3 px-3 py-2.5 active:bg-white/[0.08]">
        <ExerciseThumb image={exercise.image} muscleGroup={exercise.muscleGroup} size={44} />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{exerciseName(exercise.name)}</span>
          <span className="block truncate text-sm text-neutral-400">{formatDate(record.date)}</span>
        </span>
        <span className="shrink-0 text-right">
          <span className="block font-semibold text-amber-400 tabular-nums">{t('unit.kgValue', { v: formatWeight(record.value) })}</span>
          <span className="text-xs text-neutral-500">{t(`progress.${record.metric}`)}</span>
        </span>
      </Link>
    </li>
  );
}
