import { useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import CheckIn from '../../components/CheckIn';
import { prepareSlideAway } from '../../components/slideAway';
import Icon from '../../components/Icon';
import SyncBadge from '../../components/SyncBadge';
import { btn, card, input, Stat } from '../../components/ui';
import { parseLocalDate, toLocalDate } from '../../domain/dates';
import { formatWeight } from '../../domain/sets';
import { layoutSlots, templateColor, TEMPLATES, type TemplateSlot } from '../../domain/templates';
import { formatClock, summarize } from '../../domain/workout';
import { useDbQuery, useNow } from '../../hooks/useDbQuery';
import {
  addExercises,
  deleteWorkout,
  finalizeWorkout,
  replaceExercise,
  updateWorkout,
  type WorkoutDetail,
} from '../../repositories/workouts';
import { getTemplateColors } from '../../repositories/templates';
import { fillSlot, getRun } from '../../repositories/templateRun';
import ExercisePicker from '../exercises/ExercisePicker';
import ExerciseCard from './ExerciseCard';
import FinishSheet, { resolvableSets } from './FinishSheet';
import ReorderSheet from './ReorderSheet';
import RestBar from './RestBar';
import { t } from '../../i18n';

/**
 * The logging screen. `active`: live workout with timer, rest timer and Finish.
 * `edit`: a finished workout from History, plus date/time/duration fields.
 * Every change is written straight to the DB.
 */
export default function WorkoutEditor({ workout, mode }: { workout: WorkoutDetail; mode: 'active' | 'edit' }) {
  const navigate = useNavigate();
  const [picker, setPicker] = useState<{ replace?: string; slot?: TemplateSlot } | null>(null);
  const [finishing, setFinishing] = useState(false);
  const [reordering, setReordering] = useState(false);
  const screen = useRef<HTMLDivElement>(null);

  const minimize = () => {
    const slideDown = prepareSlideAway(screen.current!);
    navigate('/');
    slideDown();
  };

  const run = mode === 'active' ? getRun(workout.id) : null;
  const template = TEMPLATES.find((tpl) => tpl.id === run?.templateId);
  const layout = template && run ? layoutSlots(template, run.fills, workout.exercises) : null;

  // Colours change only in Settings: not worth a request per edit.
  const colors = useDbQuery(getTemplateColors, [], { key: 'template-colors', refetch: false });

  const allSets = workout.exercises.flatMap((e) => e.sets);
  const summary = summarize(allSets);

  const finish = () => {
    if (summary.sets === 0 && resolvableSets(workout).length === 0) {
      if (confirm(t('editor.noSetsDiscard'))) discard();
      return;
    }
    setFinishing(true);
  };

  const discard = async () => {
    await deleteWorkout(workout.id);
    navigate('/', { replace: true });
  };

  // Edit mode: drop incomplete sets; an edit that leaves nothing behind offers deletion.
  const done = async () => {
    if (summary.sets === 0) {
      if (confirm(t('editor.noSetsDelete'))) {
        await deleteWorkout(workout.id);
        navigate('/history', { replace: true });
      }
      return;
    }
    await finalizeWorkout(workout.id, [], {});
    navigate(`/history/${workout.id}`, { replace: true });
  };

  return (
    // Header outside the scrolling body so it always stays on top (more reliable than
    // position: sticky in iOS standalone mode).
    <div ref={screen} className={`flex h-full flex-col bg-neutral-950 ${mode === 'active' ? 'sheet-up' : ''}`}>
      <header className="shrink-0 border-b border-white/[0.06] bg-neutral-950 px-4 pt-[calc(env(safe-area-inset-top)+0.5rem)] pb-3">
        <div className="flex items-center justify-between gap-2">
          {mode === 'active' ? (
            <button className={btn.icon} onClick={minimize} aria-label={t('editor.minimize')}>
              <Icon name="chevronDown" className="h-6 w-6" />
            </button>
          ) : (
            <span className="w-10" />
          )}
          <h1 className="flex items-center gap-2 text-[17px] font-semibold">
            {workout.templateId && (
              <span className="h-3 w-3 rounded-full" style={{ background: templateColor(workout.templateId, colors) }} />
            )}
            {mode === 'active' ? t('editor.log') : t('editor.edit')}
          </h1>
          <button
            className="inline-flex items-center gap-1.5 rounded-full bg-green-500 px-4 py-2 font-semibold text-neutral-950 active:bg-green-600"
            onClick={mode === 'active' ? finish : done}
          >
            <Icon name={mode === 'active' ? 'finish' : 'check'} className="h-5 w-5" />
            {mode === 'active' ? t('editor.finish') : t('editor.done')}
          </button>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          {mode === 'active' ? <LiveDuration startedAt={workout.startedAt} /> : <span />}
          <Stat icon="weight" label={t('stat.volume')} value={t('unit.kgValue', { v: formatWeight(summary.volume) })} />
          <Stat icon="sets" label={t('stat.sets')} value={String(summary.sets)} />
        </div>
        <SyncBadge className="mt-2" />
      </header>

      <div
        className={`scroll-area flex min-h-0 flex-1 flex-col gap-3 px-4 pt-4 ${
          workout.restEndsAt && mode === 'active' ? 'pb-28' : 'pb-[max(1.5rem,env(safe-area-inset-bottom))]'
        }`}
      >
        {mode === 'edit' && <EditFields workout={workout} />}

        {layout?.rows.map(({ slot, we }) =>
          we ? (
            <ExerciseCard
              key={we.id}
              we={we}
              workoutId={workout.id}
              withRest
              onReplace={() => setPicker({ replace: we.id, slot })}
            />
          ) : (
            <button
              key={slot.key}
              className="flex items-center justify-between rounded-2xl border border-dashed border-neutral-700 px-4 py-4 text-left text-neutral-300 active:bg-neutral-900"
              onClick={() => setPicker({ slot })}
            >
              <span className="font-medium">{slot.name}</span>
              <Icon name="add" className="h-5 w-5 text-green-500" />
            </button>
          ),
        )}

        {(layout ? layout.extras : workout.exercises).map((we) => (
          <ExerciseCard
            key={we.id}
            we={we}
            workoutId={workout.id}
            withRest={mode === 'active'}
            onReplace={() => setPicker({ replace: we.id })}
          />
        ))}

        {workout.exercises.length === 0 && !layout && (
          <div className="flex flex-col items-center gap-3 py-10 text-center text-neutral-500">
            <Icon name="dumbbell" className="h-12 w-12 text-neutral-700" />
            {t('editor.empty')}
          </div>
        )}

        <button className={btn.primary} onClick={() => setPicker({})}>
          <Icon name="add" />
          {t('editor.addExercise')}
        </button>
        {workout.exercises.length > 1 && (
          <button className={btn.secondary} onClick={() => setReordering(true)}>
            <Icon name="swap" className="h-5 w-5" />
            {t('editor.reorder')}
          </button>
        )}
        <button
          className={btn.danger}
          onClick={() => {
            if (confirm(mode === 'active' ? t('editor.discardConfirm') : t('editor.deleteConfirm'))) {
              if (mode === 'active') void discard();
              else void deleteWorkout(workout.id).then(() => navigate('/history', { replace: true }));
            }
          }}
        >
          <Icon name="delete" className="h-5 w-5" />
          {mode === 'active' ? t('editor.discard') : t('editor.delete')}
        </button>
      </div>

      {mode === 'active' && workout.restEndsAt && <RestBar workoutId={workout.id} endsAt={workout.restEndsAt} />}

      {picker && (
        <ExercisePicker
          single={picker.replace !== undefined || !!picker.slot}
          title={picker.slot?.name}
          only={picker.slot?.muscle}
          onClose={() => setPicker(null)}
          onDone={(ids) => {
            setPicker(null);
            if (picker.replace !== undefined) void replaceExercise(workout.id, picker.replace, ids[0]!);
            else if (picker.slot) {
              const weId = crypto.randomUUID();
              fillSlot(workout.id, picker.slot.key, weId); // before the add, so the slot is filled when the card appears
              void addExercises(workout.id, ids, [weId]);
            } else void addExercises(workout.id, ids);
          }}
        />
      )}

      {reordering && <ReorderSheet workoutId={workout.id} exercises={workout.exercises} onClose={() => setReordering(false)} />}

      {finishing && (
        <FinishSheet
          workout={workout}
          onClose={() => setFinishing(false)}
          onFinished={() => navigate(`/history/${workout.id}`, { replace: true })}
        />
      )}
    </div>
  );
}

function LiveDuration({ startedAt }: { startedAt: string }) {
  const now = useNow();
  return <Stat icon="clock" label={t('stat.duration')} value={formatClock((now - Date.parse(startedAt)) / 1000)} />;
}

const timeOf = (iso: string) => {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

// Native date/time inputs size and align differently per browser: force one height, left text, no shrink.
const fieldLabel = 'flex min-w-0 flex-col gap-1 text-xs text-neutral-400';
const fieldInput = 'h-12 min-w-0 appearance-none px-2 text-left';

/** Title, date, start time, duration and notes of a finished workout. */
function EditFields({ workout }: { workout: WorkoutDetail }) {
  const durationMin = Math.round((Date.parse(workout.finishedAt!) - Date.parse(workout.startedAt)) / 60000);

  // Keeps duration when date or start time change.
  const setStart = (date: string, time: string, minutes = durationMin) => {
    const start = parseLocalDate(date);
    const [h, m] = time.split(':').map(Number);
    start.setHours(h ?? 0, m ?? 0);
    void updateWorkout(workout.id, {
      date: toLocalDate(start),
      startedAt: start.toISOString(),
      finishedAt: new Date(start.getTime() + minutes * 60000).toISOString(),
    });
  };

  return (
    <section className={`${card} flex flex-col gap-3 p-3`}>
      <input
        className={input}
        defaultValue={workout.title}
        placeholder={t('workout.title')}
        onChange={(e) => e.target.value.trim() && updateWorkout(workout.id, { title: e.target.value.trim() })}
      />
      <div className="grid grid-cols-[1.5fr_1fr_0.8fr] gap-2">
        <label className={fieldLabel}>
          {t('editor.date')}
          <input
            type="date"
            className={`${input} ${fieldInput}`}
            value={workout.date}
            onChange={(e) => e.target.value && setStart(e.target.value, timeOf(workout.startedAt))}
          />
        </label>
        <label className={fieldLabel}>
          {t('editor.start')}
          <input
            type="time"
            className={`${input} ${fieldInput}`}
            value={timeOf(workout.startedAt)}
            onChange={(e) => e.target.value && setStart(workout.date, e.target.value)}
          />
        </label>
        <label className={fieldLabel}>
          {t('editor.minutes')}
          <input
            className={`${input} ${fieldInput}`}
            inputMode="numeric"
            defaultValue={durationMin}
            onChange={(e) => {
              const m = Number(e.target.value);
              if (Number.isInteger(m) && m > 0) setStart(workout.date, timeOf(workout.startedAt), m);
            }}
          />
        </label>
      </div>
      <CheckIn
        rating={workout.rating}
        feelings={workout.feelings}
        onChange={(v) => void updateWorkout(workout.id, v)}
      />
      <textarea
        className={input}
        rows={2}
        defaultValue={workout.notes ?? ''}
        placeholder={t('workout.notes')}
        onChange={(e) => updateWorkout(workout.id, { notes: e.target.value })}
      />
    </section>
  );
}
