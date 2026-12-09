import { useState } from 'react';
import Icon from '../../components/Icon';
import CheckIn from '../../components/CheckIn';
import Sheet from '../../components/Sheet';
import { Button, Input } from 'glisse';
import { GlassCard, input, Stat } from '../../components/ui';
import type { Feeling, Rating } from '../../domain/checkIn';
import { prCountByWorkout } from '../../domain/progress';
import { completeValues, formatWeight } from '../../domain/sets';
import { toLocalDate } from '../../domain/dates';
import {
  finishedAtFor,
  formatClock,
  formatDuration,
  isSuspiciouslyShort,
  manualTimes,
  summarize,
  type ManualTimes,
} from '../../domain/workout';
import { useDbQuery, useNow } from '../../hooks/useDbQuery';
import { sessionsByExercise } from '../../repositories/progress';
import { finalizeWorkout, applyTemplate, updateWorkout, type WorkoutDetail } from '../../repositories/workouts';
import { templateTitle } from '../../domain/workoutDoc';
import { unmatchedExercises } from '../../domain/templates';
import type { ProgramTemplate } from '../../domain/programs';
import { confirmAsync } from '../../components/confirm';
import TemplateSheet from '../templates/TemplateSheet';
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

/** Seconds the workout would last if it ended at `now` (ms). */
const durationAt = (w: WorkoutDetail, now: number) => (Date.parse(finishedAtFor(w, now)) - Date.parse(w.startedAt)) / 1000;

/**
 * Finish flow: a suspiciously short workout is questioned first (or the flow opens straight on
 * the duration step, from the 4-hour question), then incomplete sets are resolved, then a save
 * sheet with title, notes and a summary. Callers handle the "no completed sets at all" case
 * before opening this.
 */
export default function FinishSheet({
  workout,
  start,
  onClose,
  onFinished,
}: {
  workout: WorkoutDetail;
  start?: 'duration';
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
  const [picking, setPicking] = useState(false);
  const now = useNow();
  const [step, setStep] = useState<'short' | 'duration' | 'save'>(() => {
    if (start) return start;
    const done = workout.exercises.reduce((n, e) => n + e.sets.filter((s) => s.completed).length, 0);
    return isSuspiciouslyShort(durationAt(workout, Date.now()), done) ? 'short' : 'save';
  });
  // Times set by hand on the duration step; they replace the live start and "now" as the end.
  const [times, setTimes] = useState<ManualTimes | null>(null);

  const prs = useDbQuery(
    async () =>
      prCountByWorkout([...(await sessionsByExercise({ includeWorkoutId: workout.id })).values()]).get(
        workout.id,
      ) ?? 0,
    [workout.id],
  );

  if (step === 'short') {
    return (
      <Sheet title={t('short.title')} onClose={onClose}>
        <p className="mb-4 flex items-start gap-2 text-neutral-400">
          <Icon name="warning" className="h-5 w-5 shrink-0 text-amber-400" />
          {t('short.body', { time: formatClock(durationAt(workout, now)) })}
        </p>
        <div className="flex flex-col gap-2 pb-2">
          <Button size="lg" variant="filled" icon={<Icon name="finish" />} onClick={() => setStep('save')}>
            {t('short.finish')}
          </Button>
          <Button size="lg" icon={<Icon name="clock" className="h-5 w-5" />} onClick={() => setStep('duration')}>
            {t('duration.change')}
          </Button>
        </div>
      </Sheet>
    );
  }

  if (step === 'duration') {
    return (
      <Sheet title={t('duration.title')} onClose={onClose}>
        <DurationFields
          workout={workout}
          onDone={(v) => {
            setTimes(v);
            setStep('save');
          }}
        />
      </Sheet>
    );
  }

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

  // Picking a template applies it at once. Exercises stay in the workout's order; ones the template
  // has no section for are named first, and the user can still back out. The title follows the
  // template only while the user has not typed one here.
  const applyPicked = async (tpl: ProgramTemplate) => {
    const lacking = unmatchedExercises(tpl.slots, workout.exercises);
    if (lacking.length > 0 && !(await confirmAsync(t('finish.lacking', { names: lacking.map((e) => e.name).join(', ') })))) return;
    setPicking(false);
    await applyTemplate(workout.id, tpl);
    setTitle((prev) => (prev === workout.title ? templateTitle(workout, tpl.name) : prev));
  };

  const summary = summarize(allSets);
  const duration = times
    ? (Date.parse(times.finishedAt) - Date.parse(times.startedAt)) / 1000
    : durationAt(workout, now);

  return (
    <>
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
          {!workout.templateId && (
            <Button size="lg" icon={<Icon name="plan" className="h-5 w-5" />} onClick={() => setPicking(true)}>
              {t('finish.applyTemplate')}
            </Button>
          )}
          <Button
            size="lg"
            variant="filled"
            icon={<Icon name="save" />}
            onClick={async () => {
              if (times) await updateWorkout(workout.id, { date: times.date, startedAt: times.startedAt });
              await finalizeWorkout(workout.id, [], {
                title: title.trim() || workout.title,
                notes,
                rating,
                feelings,
                finishedAt: times?.finishedAt ?? finishedAtFor(workout, Date.now()),
              });
              onFinished();
            }}
          >
            {t('finish.save')}
          </Button>
        </div>
      </Sheet>
      {picking && <TemplateSheet pickOnly onStart={(tpl) => void applyPicked(tpl)} onClose={() => setPicking(false)} />}
    </>
  );
}

const timeOf = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

// Native date/time inputs size and align differently per browser: force one height, left text, no shrink.
const fieldLabel = 'flex min-w-0 flex-col gap-1 text-xs text-neutral-400';

/** Date, start time and minutes of the workout being finished, as in the History editor. */
function DurationFields({ workout, onDone }: { workout: WorkoutDetail; onDone: (times: ManualTimes) => void }) {
  const started = new Date(workout.startedAt);
  const [date, setDate] = useState(toLocalDate(started));
  const [time, setTime] = useState(timeOf(started));
  const [minutes, setMinutes] = useState(() => String(Math.max(1, Math.round((Date.now() - started.getTime()) / 60000))));
  const now = useNow();
  const result = manualTimes(date, time, minutes, now);

  return (
    <div className="flex flex-col gap-3 pb-2">
      <p className="text-neutral-400">{t('duration.hint')}</p>
      <div className="grid grid-cols-[1.5fr_1fr_0.8fr] gap-2">
        <label className={fieldLabel}>
          {t('editor.date')}
          <Input size="lg" type="date" value={date} onValueChange={setDate} />
        </label>
        <label className={fieldLabel}>
          {t('editor.start')}
          <Input size="lg" type="time" value={time} onValueChange={setTime} />
        </label>
        <label className={fieldLabel}>
          {t('editor.minutes')}
          <Input size="lg" inputMode="numeric" value={minutes} onValueChange={setMinutes} />
        </label>
      </div>
      <p className={`text-sm ${typeof result === 'string' ? 'text-amber-400' : 'text-neutral-400'}`}>
        {result === 'invalid'
          ? t('duration.invalid')
          : result === 'future'
            ? t('duration.future')
            : t('duration.ends', { time: timeOf(new Date(result.finishedAt)) })}
      </p>
      <Button
        size="lg"
        variant="filled"
        icon={<Icon name="check" className="h-5 w-5" />}
        disabled={typeof result === 'string'}
        onClick={() => typeof result !== 'string' && onDone(result)}
      >
        {t('duration.continue')}
      </Button>
    </div>
  );
}
