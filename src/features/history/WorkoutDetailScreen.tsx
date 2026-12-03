import { Link, Navigate, useNavigate, useParams } from 'react-router';
import ExerciseThumb from '../../components/ExerciseThumb';
import Icon from '../../components/Icon';
import { Button } from 'glisse';
import { confirmAsync } from '../../components/confirm';
import { BackButton, GlassCard, LinkButton, Stat } from '../../components/ui';
import { RATING_COLOR } from '../../domain/checkIn';
import { setRecordFlags } from '../../domain/progress';
import { formatSet, formatWeight, setLabels } from '../../domain/sets';
import { formatDuration, summarize } from '../../domain/workout';
import { useDbQuery } from '../../hooks/useDbQuery';
import { sessionsByExercise } from '../../repositories/progress';
import { deleteWorkout, getWorkout } from '../../repositories/workouts';
import { SET_TYPE_COLOR } from '../workout/SetRow';
import WorkoutEditor from '../workout/WorkoutEditor';
import { formatDate } from './HistoryScreen';
import { t } from '../../i18n';
import { exerciseName } from '../../repositories/exerciseNames';

function useWorkoutParam() {
  const id = useParams().id ?? '';
  return useDbQuery(() => getWorkout(id), [id]);
}

export function WorkoutDetailScreen() {
  const navigate = useNavigate();
  const w = useWorkoutParam();
  const sessions = useDbQuery(() => sessionsByExercise(), [], { key: 'allSessions' });
  if (w === undefined) return null;
  if (w === null) return <Navigate to="/history" replace />;
  if (!w.finishedAt) return <Navigate to="/workout" replace />;

  const summary = summarize(w.exercises.flatMap((e) => e.sets));

  return (
    <div className="flex flex-col gap-4">
      <BackButton />
      <div>
        <p className="text-sm font-medium text-green-500">{formatDate(w.date)}</p>
        <h1 className="text-[28px] leading-tight font-bold tracking-tight">{w.title}</h1>
      </div>
      <GlassCard>
        <div className="grid grid-cols-3 gap-2 p-3 text-center">
          <Stat icon="clock" label={t('stat.duration')} value={formatDuration((Date.parse(w.finishedAt) - Date.parse(w.startedAt)) / 1000)} />
          <Stat icon="weight" label={t('stat.volume')} value={t('unit.kgValue', { v: formatWeight(summary.volume) })} />
          <Stat icon="sets" label={t('stat.sets')} value={String(summary.sets)} />
        </div>
      </GlassCard>
      {w.rating && (
        <div className="flex flex-wrap items-center gap-2 px-1">
          <span className="flex items-center gap-2 rounded-full bg-neutral-800 px-3 py-1.5 text-sm font-medium">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: RATING_COLOR[w.rating] }} />
            {t(`rating.${w.rating}`)}
          </span>
          {w.feelings.map((f) => (
            <span key={f} className="rounded-full bg-neutral-800 px-3 py-1.5 text-sm text-neutral-300">
              {t(`feeling.${f}`)}
            </span>
          ))}
        </div>
      )}
      {w.notes && <p className="px-1 whitespace-pre-wrap text-neutral-300">{w.notes}</p>}

      {w.exercises.map((we) => {
        const labels = setLabels(we.sets.map((s) => s.setType));
        // Only what came before this workout counts; no PR flags for cardio or while history loads.
        const all = sessions?.get(we.exerciseId) ?? [];
        const idx = all.findIndex((x) => x.workoutId === w.id);
        const prs = we.isCardio || idx < 0 ? [] : setRecordFlags(all.slice(0, idx), we.sets);
        return (
          <GlassCard key={we.id}>
            <section className="p-3">
              <Link to={`/exercises/${we.exerciseId}`} className="flex items-center gap-3">
                <ExerciseThumb image={we.image} muscleGroup={we.muscleGroup} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold text-green-500">{exerciseName(we.name)}</span>
                  {we.grip && <span className="text-sm text-neutral-400">{t('grip.named', { grip: t(`grip.${we.grip}`) })}</span>}
                </span>
                <Icon name="chevronRight" className="h-5 w-5 text-neutral-600" />
              </Link>
              {we.note && <p className="mt-2 px-1 text-sm text-neutral-400">{we.note}</p>}
              <ul className="mt-3 flex flex-col gap-1">
                {we.sets.map((s, i) => (
                  <li
                    key={s.id}
                    className={`flex items-center gap-3 rounded-lg px-3 py-1.5 text-sm ${prs[i] ? 'bg-yellow-500/20' : 'bg-neutral-800/50'}`}
                  >
                    <span className={`w-5 text-center font-bold ${SET_TYPE_COLOR[s.setType]}`}>{labels[i]}</span>
                    <span className="tabular-nums">{formatSet(s, !!we.isCardio)}</span>
                    {prs[i] && (
                      <span className="ml-auto rounded bg-amber-500 px-1 text-[9px] font-extrabold leading-4 text-neutral-950">{t('pr.badge')}</span>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          </GlassCard>
        );
      })}

      <div className="grid grid-cols-2 gap-2">
        <LinkButton to={`/history/${w.id}/edit`} icon={<Icon name="edit" className="h-5 w-5" />}>
          {t('common.edit')}
        </LinkButton>
        <Button
          size="lg"
          destructive
          icon={<Icon name="delete" className="h-5 w-5" />}
          onClick={async () => {
            if (!(await confirmAsync(t('workout.deleteConfirm')))) return;
            await deleteWorkout(w.id);
            navigate('/history', { replace: true });
          }}
        >
          {t('common.delete')}
        </Button>
      </div>
    </div>
  );
}

export function EditWorkoutScreen() {
  const w = useWorkoutParam();
  if (w === undefined) return null;
  if (w === null) return <Navigate to="/history" replace />;
  if (!w.finishedAt) return <Navigate to="/workout" replace />;
  return <WorkoutEditor workout={w} mode="edit" />;
}
