import { useState, type ReactNode } from 'react';
import { Button, Menu, Select } from 'glisse';
import { Link } from 'react-router';
import ExerciseThumb from '../../components/ExerciseThumb';
import Icon, { type IconName } from '../../components/Icon';
import Sheet from '../../components/Sheet';
import { Chip, GlassCard } from '../../components/ui';
import { completeValues, SET_TYPES, setLabels, type SetType } from '../../domain/sets';
import type { Grip } from '../../domain/exercises';
import { setRecordFlags } from '../../domain/progress';
import { formatRest, REST_OPTIONS } from '../../domain/workout';
import { useDbQuery } from '../../hooks/useDbQuery';
import { sessionsByExercise } from '../../repositories/progress';
import {
  getDefaultRest,
  GRIPS,
  resetRestSeconds,
  setRestSeconds,
} from '../../repositories/exercises';
import {
  addSet,
  completeSet,
  deleteSet,
  removeWorkoutExercise,
  setExerciseNote,
  setGrip,
  setSetType,
  uncompleteSet,
  type WorkoutExercise,
  type WorkoutSet,
} from '../../repositories/workouts';
import { requestNotificationPermission } from './notify';
import SetRow, { CARDIO_GRID, SET_GRID, SET_TYPE_COLOR } from './SetRow';
import { t } from '../../i18n';
import { exerciseName } from '../../repositories/exerciseNames';

const SET_TYPE_LETTER: Record<SetType, string> = {
  normal: '1',
  warmup: t('setLetter.warmup'),
  drop: t('setLetter.drop'),
  failure: t('setLetter.failure'),
};

export default function ExerciseCard({
  we,
  workoutId,
  withRest,
  previousNote,
  onReplace,
  entering = false,
}: {
  we: WorkoutExercise;
  workoutId: string;
  /** Rest timer only runs during a live workout, not when editing history. */
  withRest: boolean;
  /** Latest note left on this exercise in an earlier workout. */
  previousNote?: string;
  onReplace: () => void;
  /** Just added to the workout: the card animates in. */
  entering?: boolean;
}) {
  const [sheet, setSheet] = useState<'rest' | null>(null);
  const [typeFor, setTypeFor] = useState<WorkoutSet | null>(null);
  const [shaking, setShaking] = useState<string | null>(null);

  // PR badges only in a live workout (editing history would compare a workout with itself) and not for cardio.
  const live = withRest && !we.isCardio;
  const history = useDbQuery(
    async () => (live ? ((await sessionsByExercise({ exerciseId: we.exerciseId })).get(we.exerciseId) ?? []) : []),
    [live, we.exerciseId],
    { key: 'exerciseSessions', refetch: false },
  );
  // Offline or still loading: no history, no badges.
  const prs = history ? setRecordFlags(history, we.sets) : [];
  const labels = setLabels(we.sets.map((s) => s.setType));
  const close = () => setSheet(null);

  const toggle = (set: WorkoutSet, i: number) => {
    if (set.completed) return void uncompleteSet(workoutId, set.id);
    const values = completeValues(set, we.previous[i]);
    if (!values) {
      setShaking(set.id);
      setTimeout(() => setShaking(null), 400);
      return;
    }
    requestNotificationPermission();
    void completeSet(workoutId, set.id, values, withRest ? { seconds: we.restSeconds } : undefined);
  };

  return (
    <GlassCard className={entering ? 'card-in' : undefined}>
      <section className="p-3">
        <div className="flex items-center gap-3">
          <ExerciseThumb image={we.image} muscleGroup={we.muscleGroup} size={48} />
          <Link to={`/exercises/${we.exerciseId}`} className="min-w-0 flex-1 truncate text-[17px] font-semibold text-green-500">
            {exerciseName(we.name)}
          </Link>
          <Menu
            aria-label={t('card.menu')}
            align="end"
            items={[
              { label: t('picker.replace'), icon: <Icon name="swap" className="h-5 w-5" />, onSelect: onReplace },
              {
                label: t('card.remove'),
                icon: <Icon name="delete" className="h-5 w-5" />,
                destructive: true,
                onSelect: () => void removeWorkoutExercise(workoutId, we.id),
              },
            ]}
          />
        </div>
  
        {/* Uncontrolled: DB reloads must not clobber typing. The note belongs to this workout only;
            the one from last time is just the placeholder. */}
        <input
          className="mt-2 w-full rounded-lg bg-transparent px-1 py-1 text-sm text-neutral-300 outline-none placeholder:text-neutral-600 focus:bg-neutral-800"
          defaultValue={we.note ?? ''}
          placeholder={previousNote ?? t('card.note')}
          aria-label={t('card.note')}
          maxLength={120}
          enterKeyHint="done"
          onChange={(e) => void setExerciseNote(workoutId, we.id, e.target.value)}
        />
  
        {(withRest || we.grip) && (
          <div className="mt-2 flex flex-wrap gap-2">
            {we.grip && (
              <Select
                size="sm"
                aria-label={t('grip.named', { grip: t(`grip.${we.grip}`) })}
                // a workout cached before 0.8.0 has no `grips`; offer every grip until it is reloaded
                items={(we.grips ?? GRIPS).map((g) => ({ value: g, label: t('grip.named', { grip: t(`grip.${g}`) }) }))}
                value={we.grip}
                onValueChange={(g) => void setGrip(workoutId, we.id, g as Grip)}
              />
            )}
            {withRest && (
              <Pill icon="timer" onClick={() => setSheet('rest')}>
                {t('card.rest', { rest: formatRest(we.restSeconds) })}
              </Pill>
            )}
          </div>
        )}
  
        <div className={`${we.isCardio ? CARDIO_GRID : SET_GRID} mt-3 text-center text-[11px] font-semibold tracking-wide text-neutral-500`}>
          <span>{t('col.set')}</span>
          {we.isCardio ? (
            <>
              <span>{t('col.time')}</span>
              <span>{t('col.kmh')}</span>
              <span>{t('col.incline')}</span>
            </>
          ) : (
            <>
              <span>{t('col.previous')}</span>
              <span>{t('col.kg')}</span>
              <span>{t('col.reps')}</span>
            </>
          )}
          <span className="flex justify-center">
            <Icon name="check" className="h-4 w-4" />
          </span>
        </div>
        {we.sets.map((s, i) => (
          <SetRow
            key={s.id}
            workoutId={workoutId}
            set={s}
            label={labels[i]!}
            previous={we.previous[i]}
            cardio={!!we.isCardio}
            shaking={shaking === s.id}
            pr={!!prs[i]}
            onLabel={() => setTypeFor(s)}
            onToggle={() => toggle(s, i)}
          />
        ))}
        <Button className="mt-2 w-full" icon={<Icon name="add" className="h-5 w-5" />} onClick={() => addSet(workoutId, we.id)}>
          {t('card.addSet')}
        </Button>
  
        {typeFor && (
          <Sheet title={t('card.setType')} onClose={() => setTypeFor(null)}>
            <div className="flex flex-col gap-2 pb-2">
              {SET_TYPES.map((type) => (
                <Button
                  key={type}
                  size="lg"
                  variant={type === typeFor.setType ? 'filled' : 'glass'}
                  className="w-full justify-start!"
                  icon={<span className={`w-5 text-center font-bold ${type === typeFor.setType ? '' : SET_TYPE_COLOR[type]}`}>{SET_TYPE_LETTER[type]}</span>}
                  onClick={() => {
                    void setSetType(workoutId, typeFor.id, type);
                    setTypeFor(null);
                  }}
                >
                  {t(`setType.${type}`)}
                </Button>
              ))}
              <Button
                size="lg"
                destructive
                className="w-full justify-start!"
                icon={<Icon name="delete" className="h-5 w-5" />}
                onClick={() => {
                  void deleteSet(workoutId, typeFor.id);
                  setTypeFor(null);
                }}
              >
                {t('card.deleteSet')}
              </Button>
            </div>
          </Sheet>
        )}
  
        {sheet === 'rest' && <RestSheet we={we} onClose={close} />}
  
      </section>
    </GlassCard>
  );
}

function Pill({ icon, onClick, children }: { icon: IconName; onClick: () => void; children: ReactNode }) {
  return (
    <Button size="sm" icon={<Icon name={icon} className="h-4 w-4 text-green-500" />} onClick={onClick}>
      {children}
      <Icon name="chevronDown" className="h-4 w-4 text-neutral-500" />
    </Button>
  );
}

/** Per-exercise rest: a fixed value (kept for this exercise) or "use default" from Settings. */
function RestSheet({ we, onClose }: { we: WorkoutExercise; onClose: () => void }) {
  const defaultRest = useDbQuery(getDefaultRest, []);
  const pick = (seconds: number) => {
    void setRestSeconds(we.exerciseId, seconds);
    onClose();
  };
  return (
    <Sheet title={t('card.restTitle', { name: exerciseName(we.name) })} onClose={onClose}>
      <div className="flex flex-col gap-3 pb-2">
        <Button
          size="lg"
          variant={!we.restCustom ? 'filled' : 'glass'}
          className="w-full justify-between!"
          onClick={() => {
            void resetRestSeconds(we.exerciseId);
            onClose();
          }}
        >
          <span>
            {t('card.useDefault')}
            {defaultRest !== undefined && ` (${formatRest(defaultRest)})`}
          </span>
          {!we.restCustom && <Icon name="check" className="h-5 w-5" />}
        </Button>
        <div className="grid grid-cols-3 gap-2">
          {REST_OPTIONS.map((s) => (
            <Chip key={s} size="lg" on={!!we.restCustom && s === we.restSeconds} onClick={() => pick(s)}>
              {formatRest(s)}
            </Chip>
          ))}
        </div>
      </div>
    </Sheet>
  );
}
