import { Link } from 'react-router';
import Icon from '../../components/Icon';
import { GlassCard, PageHeader } from '../../components/ui';
import { parseLocalDate } from '../../domain/dates';
import { prCountByWorkout } from '../../domain/progress';
import { formatWeight } from '../../domain/sets';
import { formatDuration } from '../../domain/workout';
import { useDbQuery } from '../../hooks/useDbQuery';
import { sessionsByExercise } from '../../repositories/progress';
import { listHistory } from '../../repositories/workouts';
import TonnageChart from './TonnageChart';
import { dateLocale, t, tn } from '../../i18n';
import { exerciseName } from '../../repositories/exerciseNames';

export const formatDate = (date: string) =>
  parseLocalDate(date).toLocaleDateString(dateLocale(), { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

export default function HistoryScreen() {
  const data = useDbQuery(async () => {
    const [items, sessions] = await Promise.all([listHistory(), sessionsByExercise()]);
    return { items, prs: prCountByWorkout([...sessions.values()]) };
  }, [], { key: 'history' });

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title={t('tab.history')} subtitle={data ? tn(data.items.length, 'history.workouts') : undefined} />
      {data?.items.length === 0 && (
        <div className="flex flex-col items-center gap-3 py-16 text-center text-neutral-500">
          <Icon name="history" className="h-12 w-12 text-neutral-700" />
          {t('history.empty')}
        </div>
      )}
      {data && data.items.length > 0 && <TonnageChart workouts={data.items} />}
      {data?.items.map((w) => {
        const prs = data.prs.get(w.id) ?? 0;
        return (
          <GlassCard key={w.id} interactive>
            <Link to={`/history/${w.id}`} className="flex flex-col gap-3 p-4">
              <div>
                <h2 className="truncate text-lg font-semibold">{w.title}</h2>
                <p className="text-sm text-neutral-400">{formatDate(w.date)}</p>
              </div>
              <div className="flex gap-4 text-sm text-neutral-300">
                <span className="flex items-center gap-1.5">
                  <Icon name="clock" className="h-4 w-4 text-neutral-500" />
                  {formatDuration((Date.parse(w.finishedAt!) - Date.parse(w.startedAt)) / 1000)}
                </span>
                <span className="flex items-center gap-1.5">
                  <Icon name="weight" className="h-4 w-4 text-neutral-500" />
                  {t('unit.kgValue', { v: formatWeight(w.volume) })}
                </span>
                {prs > 0 && (
                  <span className="flex items-center gap-1.5 text-amber-400">
                    <Icon name="trophy" className="h-4 w-4" />
                    {tn(prs, 'history.prs')}
                  </span>
                )}
              </div>
              <ul className="flex flex-col gap-1 border-t border-white/[0.06] pt-3 text-sm text-neutral-400">
                {w.exercises.slice(0, 5).map((e, i) => (
                  <li key={i} className="truncate">
                    <span className="font-medium text-neutral-200">{e.sets} ×</span> {exerciseName(e.name)}
                    {e.grip && <span className="text-neutral-500"> · {t(`grip.${e.grip}`)}</span>}
                  </li>
                ))}
                {w.exercises.length > 5 && <li>{t('history.more', { n: w.exercises.length - 5 })}</li>}
              </ul>
            </Link>
          </GlassCard>
        );
      })}
    </div>
  );
}
