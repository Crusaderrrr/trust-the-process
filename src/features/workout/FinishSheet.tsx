import { useState } from 'react';
import Icon from '../../components/Icon';
import CheckIn from '../../components/CheckIn';
import Sheet from '../../components/Sheet';
import { Button, Input } from 'glisse';
import { GlassCard, input, Stat } from '../../components/ui';
import type { Feeling, Rating } from '../../domain/checkIn';
import { prCountByWorkout } from '../../domain/progress';
import { completeValues, formatWeight } from '../../domain/sets';
import { finishedAtFor, formatDuration, summarize } from '../../domain/workout';
import { useDbQuery, useNow } from '../../hooks/useDbQuery';
import { sessionsByExercise } from '../../repositories/progress';
import { finalizeWorkout, type WorkoutDetail } from '../../repositories/workouts';
import { t, tn } from '../../i18n';

/** Incomplete sets that could be ticked now (have values, or Previous to fall back on). */
export function resolvableSets(w: WorkoutDetail) {
  return w.exercises.flatMap((we) =>
    we.sets.flatMap((s, i) => {
      if (s.completed) return [];
      const v = completeValues(s, we.previous[i]);
      return v ? [{ id: s.id, ...v }] : [];
    }),
  );
}

/**
 * Finish flow: resolve incomplete sets first, then a save sheet with title, notes
 * and a summary. Callers handle the "no completed sets at all" case before opening this.
 */
export default function FinishSheet({
  workout,
  onClose,
  onFinished,
}: {
  workout: WorkoutDetail;
  onClose: () => void;
  onFinished: () => void;
}) {
  const allSets = workout.exercises.flatMap((e) => e.sets);
  const incomplete = allSets.filter((s) => !s.completed).length;
  const completed = allSets.length - incomplete;
  const resolvable = resolvableSets(workout);

  const [title, setTitle] = useState(workout.title);
  const [notes, setNotes] = useState(workout.notes ?? '');
  const [rating, setRating] = useState<Rating | null>(null);
  const [feelings, setFeelings] = useState<Feeling[]>([]);
  const now = useNow();

  const prs = useDbQuery(
    async () =>
      prCountByWorkout([...(await sessionsByExercise({ includeWorkoutId: workout.id })).values()]).get(
        workout.id,
      ) ?? 0,
    [workout.id],
  );

  if (incomplete > 0) {
    return (
      <Sheet title={t('finish.unfinished')} onClose={onClose}>
        <p className="mb-4 flex items-center gap-2 text-neutral-400">
          <Icon name="warning" className="h-5 w-5 text-amber-400" />
          {tn(incomplete, 'finish.notDone')}
          {completed > 0 && ` ${t('finish.discards')}`}
        </p>
        <div className="flex flex-col gap-2 pb-2">
          {completed > 0 && (
            <Button size="lg" variant="filled" icon={<Icon name="finish" />} onClick={() => finalizeWorkout(workout.id, [], {})}>
              {t('finish.anyway')}
            </Button>
          )}
          {resolvable.length > 0 && (
            <Button size="lg" icon={<Icon name="check" className="h-5 w-5" />} onClick={() => finalizeWorkout(workout.id, resolvable, {})}>
              {resolvable.length === incomplete ? t('finish.completeAll') : tn(resolvable.length, 'finish.completeSome')}
            </Button>
          )}
          <Button size="lg" onClick={onClose}>
            {t('finish.keep')}
          </Button>
        </div>
      </Sheet>
    );
  }

  const summary = summarize(allSets);
  const finishedAt = finishedAtFor(workout, now);
  const duration = (Date.parse(finishedAt) - Date.parse(workout.startedAt)) / 1000;

  return (
    <Sheet title={t('finish.save')} onClose={onClose}>
      <div className="flex flex-col gap-3 pb-2">
        <Input size="lg" value={title} onValueChange={setTitle} placeholder={t('workout.title')} />
        <CheckIn
          rating={rating}
          feelings={feelings}
          onChange={(v) => {
            setRating(v.rating);
            setFeelings(v.feelings);
          }}
        />
        <textarea
          className={input}
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder={t('workout.notes')}
        />
        <GlassCard>
          <div className="grid grid-cols-4 gap-1 p-3 text-center">
            <Stat icon="clock" label={t('stat.time')} value={formatDuration(duration)} />
            <Stat icon="weight" label={t('stat.volume')} value={t('unit.kgValue', { v: formatWeight(summary.volume) })} />
            <Stat icon="sets" label={t('stat.sets')} value={String(summary.sets)} />
            <Stat icon="trophy" label={t('stat.prs')} value={prs === undefined ? '…' : String(prs)} />
          </div>
        </GlassCard>
        <Button
          size="lg"
          variant="filled"
          icon={<Icon name="save" />}
          onClick={async () => {
            await finalizeWorkout(workout.id, [], {
              title: title.trim() || workout.title,
              notes,
              rating,
              feelings,
              finishedAt: finishedAtFor(workout, Date.now()),
            });
            onFinished();
          }}
        >
          {t('finish.save')}
        </Button>
      </div>
    </Sheet>
  );
}
