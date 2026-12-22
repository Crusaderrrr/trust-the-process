import { useMemo } from 'react';
import { Link } from 'react-router';
import ExerciseThumb from '../../components/ExerciseThumb';
import Icon from '../../components/Icon';
import { GlassCard, LinkButton, SectionTitle } from '../../components/ui';
import { today } from '../../domain/dates';
import { mostUsed, records, weekStreak, type Session } from '../../domain/progress';
import { formatWeight } from '../../domain/sets';
import { t, tn } from '../../i18n';
import { exerciseName } from '../../repositories/exerciseNames';
import type { Exercise } from '../../repositories/exercises';
import { formatDate } from '../history/HistoryScreen';
import ExerciseUseRow from './ExerciseUseRow';

const SHOWN = 5;

export function Streak({ dates }: { dates: string[] }) {
  const { current, best } = weekStreak(dates, today());
  return (
    <GlassCard>
      <div className="flex items-center gap-3 px-4 py-3">
        <span className="ui-row-accent flex h-8 w-8 shrink-0 items-center justify-center rounded-lg">
          <Icon name="fire" className="h-[18px] w-[18px]" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-medium">{t('stats.streak')}</span>
          <span className="text-sm text-neutral-400">{t('stats.best', { weeks: tn(best, 'stats.weeks') })}</span>
        </span>
        <span className="text-lg font-bold text-green-500">{tn(current, 'stats.weeks')}</span>
      </div>
    </GlassCard>
  );
}

export function MostUsed({ sessions, exercises }: { sessions: Map<number, Session[]>; exercises: Map<number, Exercise> }) {
  const used = useMemo(() => mostUsed(sessions), [sessions]);
  if (used.length === 0) return null;
  return (
    <section className="flex flex-col gap-2">
      <SectionTitle>{t('stats.mostUsed')}</SectionTitle>
      <GlassCard>
        <ul className="divide-y divide-white/[0.06] overflow-hidden">
          {used.slice(0, SHOWN).map((u) => {
            const exercise = exercises.get(u.exerciseId);
            return exercise && <ExerciseUseRow key={u.exerciseId} exercise={exercise} workouts={u.workouts} />;
          })}
        </ul>
      </GlassCard>
      {used.length > SHOWN && <LinkButton to="/progress/exercises">{t('stats.allExercises')}</LinkButton>}
    </section>
  );
}

export function RecentRecords({ sessions, exercises }: { sessions: Map<number, Session[]>; exercises: Map<number, Exercise> }) {
  const list = useMemo(() => records(sessions).slice(0, SHOWN), [sessions]);
  if (list.length === 0) return null;
  return (
    <section className="flex flex-col gap-2">
      <SectionTitle>{t('stats.records')}</SectionTitle>
      <GlassCard>
        <ul className="divide-y divide-white/[0.06] overflow-hidden">
          {list.map((r) => {
            const exercise = exercises.get(r.exerciseId);
            return (
              exercise && (
                <li key={`${r.exerciseId}|${r.workoutId}`}>
                  <Link to={`/history/${r.workoutId}`} className="flex items-center gap-3 px-3 py-2.5 active:bg-white/[0.08]">
                    <ExerciseThumb image={exercise.image} muscleGroup={exercise.muscleGroup} size={44} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{exerciseName(exercise.name)}</span>
                      <span className="block truncate text-sm text-neutral-400">{formatDate(r.date)}</span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="block font-semibold text-amber-400 tabular-nums">
                        {t('unit.kgValue', { v: formatWeight(r.value) })}
                      </span>
                      <span className="text-xs text-neutral-500">{t(`progress.${r.metric}`)}</span>
                    </span>
                  </Link>
                </li>
              )
            );
          })}
        </ul>
      </GlassCard>
    </section>
  );
}
