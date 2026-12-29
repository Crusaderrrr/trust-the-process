import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, XAxis, YAxis } from 'recharts';
import { Button } from 'glisse';
import { confirmAsync } from '../../components/confirm';
import GripIcon from '../../components/GripIcon';
import Icon from '../../components/Icon';
import MuscleIcon from '../../components/MuscleIcon';
import { BackButton, Chip, GlassCard, LinkButton, Row, SectionTitle, Segmented } from '../../components/ui';
import { useEntrance } from '../../components/useEntrance';
import { parseLocalDate, today } from '../../domain/dates';
import { personalRecords, RANGES, rangeStart, sessionStats, type Range, type SessionStats } from '../../domain/progress';
import { formatSet, formatWeight, setLabels } from '../../domain/sets';
import { useDbQuery } from '../../hooks/useDbQuery';
import { getCatalogEntry } from '../../repositories/catalog';
import {
  getExercise,
  GRIPS,
  linkExercise,
  listExercises,
  removeExercise,
  setExerciseImage,
  setFavorite,
  unarchiveExercise,
  type Grip,
} from '../../repositories/exercises';
import { sessionsByExercise } from '../../repositories/progress';
import ExercisePicker from '../exercises/ExercisePicker';
import Hint from '../guide/Hint';
import { photoToDataUrl } from '../exercises/photo';
import RenameExerciseSheet from '../exercises/RenameExerciseSheet';
import { formatDate } from '../history/HistoryScreen';
import { SET_TYPE_COLOR } from '../workout/SetRow';
import ExerciseAbout, { ExercisePoses } from './ExerciseAbout';
import { dateLocale, t } from '../../i18n';
import { exerciseName } from '../../repositories/exerciseNames';

const METRICS = {
  topWeight: t('progress.topWeight'),
  e1rm: t('progress.e1rm'),
  volume: t('stat.volume'),
} as const;
type Metric = keyof typeof METRICS;
const kg = (v: number) => t('unit.kgValue', { v: formatWeight(v) });

const shortDate = (d: string) => parseLocalDate(d).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short' });

// Keyed by id so a related exercise starts with fresh tabs and filters.
export default function ExerciseProgressScreen() {
  const id = Number(useParams().id);
  return <Exercise key={id} id={id} />;
}

function Exercise({ id }: { id: number }) {
  const navigate = useNavigate();
  const [range, setRange] = useState<Range>('3M');
  const [metric, setMetric] = useState<Metric>('topWeight');
  const [grip, setGrip] = useState<Grip | 'all'>('all');
  const [tab, setTab] = useState<'about' | 'progress'>('about');
  const [linking, setLinking] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  const data = useDbQuery(async () => {
    const [exercise, sessions] = await Promise.all([getExercise(id), sessionsByExercise({ exerciseId: id })]);
    return { exercise, sessions: sessions.get(id) ?? [] };
  }, [id], { key: 'exercise-progress' });
  const catalogId = data?.exercise?.catalogId;
  // Reference data: fetched once per visit, not after every change.
  const entry = useDbQuery(
    async () => (catalogId ? getCatalogEntry(catalogId) : null),
    [catalogId],
    { key: 'catalog-entry', refetch: false },
  );
  const loaded = !!data;
  // Mounted hidden, shown once the exercise and (for a library one) its catalog entry are here.
  const body = useRef<HTMLDivElement>(null);
  const entrance = useEntrance(!!data && (!data.exercise?.catalogId || entry !== undefined), body);
  // Braces matter: newer browsers return a Promise here, which React would call as a cleanup.
  useEffect(() => {
    top.current?.scrollIntoView();
  }, [loaded]);

  if (!data) return null;
  const { exercise, sessions: allSessions } = data;
  if (!exercise) return <Navigate to="/exercises" replace />;

  // Grip filter only lists grips that actually appear in the history.
  const usedGrips = GRIPS.filter((g) => allSessions.some((s) => s.grip === g));
  const sessions = grip === 'all' ? allSessions : allSessions.filter((s) => s.grip === grip);
  const stats = sessions.map(sessionStats).filter((s): s is SessionStats => s !== null);
  const from = rangeStart(range, today());
  const shown = stats.filter((s) => s.date >= from);
  const pr = personalRecords(stats);
  // Exercises without a catalog entry (custom ones) only have their history to show.
  const about = !!catalogId && tab === 'about';

  const link = async (otherId: number) => {
    setLinking(false);
    const target = (await listExercises()).find((e) => e.id === otherId)?.catalogId;
    if (!target) return;
    try {
      await linkExercise(id, target);
    } catch (e) {
      alert(e instanceof Error ? e.message : t('progress.linkFailed'));
    }
  };

  const remove = async () => {
    const msg = exercise.isCustom
      ? t('progress.removeConfirm')
      : t('progress.archiveConfirm');
    if (!(await confirmAsync(msg))) return;
    await removeExercise(id);
    navigate('/exercises', { replace: true });
  };

  return (
    <div ref={top} className="flex flex-col gap-4">
      <BackButton />
      {/* Back stays put; everything under it is the entrance (useEntrance). */}
      <div ref={body} className={`flex flex-col gap-4 ${entrance}`}>
      <div className="flex items-center gap-3">
        <MuscleIcon group={exercise.muscleGroup} size={52} />
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl leading-tight font-bold tracking-tight">{exerciseName(exercise.name)}</h1>
          <p className="text-sm text-neutral-400">
            {t(`muscle.${exercise.muscleGroup}`)} · {t(`equipment.${exercise.equipment}`)}
            {exercise.archived ? ` · ${t('exercise.archived')}` : ''}
          </p>
        </div>
        <Button
          tint={exercise.favorite ? 'var(--color-amber-400)' : undefined}
          icon={<Icon name={exercise.favorite ? 'star' : 'starOutline'} className="h-6 w-6" />}
          onClick={() => setFavorite(id, !exercise.favorite)}
          aria-label={exercise.favorite ? t('exercise.unfavourite') : t('exercise.favourite')}
        />
      </div>

      {!!exercise.isCustom && !catalogId && id > 0 && <Hint id="own" />}

      {catalogId && (
        <Segmented
          size="lg"
          items={(['about', 'progress'] as const).map((v) => ({ value: v, label: t(`progress.tab.${v}`) }))}
          value={tab}
          onValueChange={(v) => setTab(v as 'about' | 'progress')}
        />
      )}

      {/* Under the header and tabs, so switching tabs leaves those where they are. */}
      {about && entry ? (
        <ExercisePoses entry={entry} />
      ) : (
        !catalogId &&
        exercise.image && (
          <img src={exercise.image} alt={exerciseName(exercise.name)} className="aspect-[3/2] w-full rounded-2xl bg-white object-cover" />
        )
      )}

      {about ? (
        entry ? (
          <ExerciseAbout entry={entry} />
        ) : (
          entry === null && <p className="py-8 text-center text-sm text-neutral-500">{t('progress.noDetails')}</p>
        )
      ) : (
        <>
      {usedGrips.length > 0 && (
        <div className="-mx-4 -my-3 flex gap-2 overflow-x-auto px-4 py-3">
          <Chip on={grip === 'all'} onClick={() => setGrip('all')}>
            {t('progress.allGrips')}
          </Chip>
          {usedGrips.map((g) => (
            <Chip key={g} on={grip === g} icon={<GripIcon grip={g} />} onClick={() => setGrip(g)}>
              {t(`grip.${g}`)}
            </Chip>
          ))}
        </div>
      )}

      {/* kg PRs and charts mean nothing for cardio; its sessions list below is the history. */}
      {!exercise.isCardio && (
        <>
          <div className="grid grid-cols-3 gap-2">
            <PrCard title={t('progress.heaviest')} value={pr.topWeight && kg(pr.topWeight.value)} date={pr.topWeight?.date} />
            <PrCard title={t('progress.bestE1rm')} value={pr.e1rm && kg(Math.round(pr.e1rm.value * 10) / 10)} date={pr.e1rm?.date} />
            <PrCard title={t('progress.bestVolume')} value={pr.volume && kg(pr.volume.value)} date={pr.volume?.date} />
          </div>

          <GlassCard>
            <section className="flex flex-col gap-3 p-3">
              <div className="flex gap-1 rounded-xl bg-neutral-800/60 p-1">
                {(Object.keys(METRICS) as Metric[]).map((m) => (
                  <button
                    key={m}
                    className={`flex-1 rounded-lg py-1.5 text-sm font-medium ${m === metric ? 'bg-neutral-700 text-neutral-100' : 'text-neutral-400'}`}
                    onClick={() => setMetric(m)}
                  >
                    {METRICS[m]}
                  </button>
                ))}
              </div>
              {shown.length === 0 ? (
                <div className="flex h-44 flex-col items-center justify-center gap-2 text-sm text-neutral-500">
                  <Icon name="trending" className="h-8 w-8 text-neutral-700" />
                  {t('progress.empty')}
                </div>
              ) : (
                // Keyed by what it shows: another range or grip starts with nothing selected.
                <Chart key={`${range}|${grip}`} data={shown} metric={metric} />
              )}
              <Segmented
                items={(Object.keys(RANGES) as Range[]).map((r) => ({ value: r, label: t(`range.${r}`) }))}
                value={range}
                onValueChange={(r) => setRange(r as Range)}
              />
            </section>
          </GlassCard>
        </>
      )}

      {sessions.length > 0 && (
        <section className="flex flex-col gap-2">
          <SectionTitle>{t('progress.sessions')}</SectionTitle>
          {[...sessions].reverse().map((s) => {
            const labels = setLabels(s.sets.map((x) => x.setType));
            return (
              <GlassCard key={`${s.workoutId}-${s.grip}`} interactive>
                <button
                  className="flex w-full flex-col gap-2 p-3 text-left"
                  onClick={() => navigate(`/history/${s.workoutId}`)}
                >
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-neutral-300">{formatDate(s.date)}</span>
                    {s.grip && (
                      <span className="flex items-center gap-1 rounded-full bg-neutral-800 px-2 py-0.5 text-xs text-neutral-300">
                        <Icon name="grip" className="h-3.5 w-3.5" />
                        {t(`grip.${s.grip}`)}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5 text-sm">
                    {s.sets.map((x, i) => (
                      <span key={i} className="rounded-md bg-neutral-800/70 px-2 py-0.5 tabular-nums">
                        <span className={`font-bold ${SET_TYPE_COLOR[x.setType]}`}>{labels[i]}</span>{' '}
                        {formatSet(x, !!exercise.isCardio)}
                      </span>
                    ))}
                  </div>
                </button>
              </GlassCard>
            );
          })}
        </section>
      )}

      <section className="flex flex-col gap-2">
        <SectionTitle>{t('progress.settings')}</SectionTitle>
        <GlassCard>
          <div className="divide-y divide-ink/[0.06] overflow-hidden">
            {!!exercise.isCustom && id > 0 && (
              <Row icon="edit" iconBg="ui-row-accent" title={t('exercise.rename')} onClick={() => setRenaming(true)} chevron />
            )}
            <label className="block cursor-pointer">
              <Row icon="camera" iconBg="bg-sky-600 text-white" title={exercise.image ? t('exercise.changePhoto') : t('exercise.addPhoto')} chevron />
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (file) await setExerciseImage(id, await photoToDataUrl(file));
                  e.target.value = '';
                }}
              />
            </label>
            {exercise.image && (
              <Row icon="image" iconBg="ui-row-muted" title={t('exercise.removePhoto')} onClick={() => setExerciseImage(id, null)} />
            )}
            {!!exercise.isCustom && !catalogId && id > 0 && (
              <Row icon="swap" iconBg="ui-row-accent" title={t('progress.link')} onClick={() => setLinking(true)} chevron />
            )}
            {exercise.archived ? (
              <Row icon="unarchive" iconBg="ui-row-accent" title={t('progress.unarchive')} onClick={() => unarchiveExercise(id)} />
            ) : (
              <Row
                icon={exercise.isCustom ? 'delete' : 'archive'}
                iconBg="bg-red-600 text-white"
                title={exercise.isCustom ? t('progress.remove') : t('progress.archive')}
                onClick={remove}
              />
            )}
          </div>
        </GlassCard>
      </section>
        </>
      )}
      </div>
      {renaming && <RenameExerciseSheet id={id} initial={exerciseName(exercise.name)} onClose={() => setRenaming(false)} />}
      {linking && (
        <ExercisePicker single libraryOnly title={t('progress.link')} onDone={([other]) => void link(other!)} onClose={() => setLinking(false)} />
      )}
    </div>
  );
}

function PrCard({ title, value, date }: { title: string; value: string | null; date?: string }) {
  return (
    <GlassCard>
      <div className="p-3">
        <div className="flex items-center gap-1 text-xs text-neutral-400">
          <Icon name="trophy" className="h-3.5 w-3.5 text-amber-400" />
          {title}
        </div>
        <div className="mt-1 font-semibold tabular-nums">{value ?? '—'}</div>
        {date && <div className="text-xs text-neutral-500">{shortDate(date)}</div>}
      </div>
    </GlassCard>
  );
}

/** Tap or drag to select a session; the button below shows its value and opens the workout. */
function Chart({ data, metric }: { data: SessionStats[]; metric: Metric }) {
  // By index: one day, or one workout with two grips, can have several points.
  const [selected, setSelected] = useState<number | null>(null);
  const chart = useRef<HTMLDivElement>(null);
  const point = selected === null ? undefined : data[selected];
  const value = point?.[metric] ?? null;

  /** Selects the point nearest to the pointer; the points are spread evenly from edge to edge of the plot. */
  function pick(e: PointerEvent) {
    const plot = chart.current?.querySelector('.recharts-cartesian-grid')?.getBoundingClientRect();
    if (!plot || plot.width === 0) return;
    const at = ((e.clientX - plot.left) / plot.width) * (data.length - 1);
    let nearest: number | null = null;
    data.forEach((d, i) => {
      if (d[metric] === null) return; // no e1RM past 12 reps: nothing drawn there
      if (nearest === null || Math.abs(i - at) < Math.abs(nearest - at)) nearest = i;
    });
    setSelected(nearest);
  }

  return (
    <>
      {/* pan-y: a horizontal drag scrubs along the line, a vertical one still scrolls the page. */}
      <div
        ref={chart}
        className="touch-pan-y select-none"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          pick(e);
        }}
        onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && pick(e)}
      >
        <ResponsiveContainer width="100%" height={180}>
          <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
            <defs>
              <linearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--color-green-500)" stopOpacity={0.35} />
                <stop offset="100%" stopColor="var(--color-green-500)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="var(--color-neutral-700)" vertical={false} />
            <XAxis dataKey="date" tickFormatter={shortDate} tick={{ fill: 'var(--color-neutral-500)', fontSize: 11 }} stroke="var(--color-neutral-700)" />
            <YAxis domain={['auto', 'auto']} tick={{ fill: 'var(--color-neutral-500)', fontSize: 11 }} stroke="var(--color-neutral-700)" />
            <Area
              type="monotone"
              dataKey={metric}
              stroke="var(--color-green-500)"
              strokeWidth={2.5}
              fill="url(#fill)"
              dot={({ cx, cy, index }: { cx?: number; cy?: number; index?: number }) =>
                cx == null || cy == null ? (
                  <g key={index} />
                ) : index === selected ? (
                  <circle key={index} cx={cx} cy={cy} r={6} fill="#fff" stroke="var(--color-green-500)" strokeWidth={3} />
                ) : (
                  <circle key={index} cx={cx} cy={cy} r={3} fill="var(--color-green-500)" />
                )
              }
              connectNulls
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      {point && value !== null && (
        <LinkButton to={`/history/${point.workoutId}`} className="w-full justify-between!">
          <span className="min-w-0 truncate">
            <span className="text-neutral-400">{formatDate(point.date)}</span> · {kg(Math.round(value * 10) / 10)}
          </span>
          <span className="flex shrink-0 items-center gap-1 text-green-500">
            {t('common.open')}
            <Icon name="chevronRight" className="h-5 w-5" />
          </span>
        </LinkButton>
      )}
    </>
  );
}
