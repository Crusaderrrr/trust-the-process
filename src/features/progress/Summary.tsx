import { GlassCard } from '../../components/ui';
import { distribution, inPeriod } from '../../domain/distribution';
import { previousPeriod } from '../../domain/progress';
import { formatWeight } from '../../domain/sets';
import { formatDuration } from '../../domain/workout';
import type { Period } from '../../domain/dates';
import { t } from '../../i18n';
import type { HistoryItem } from '../../repositories/workouts';
import Change from './Change';

/** The period's totals, each against the equally long period before. */
export default function Summary({ history, prs, period }: { history: HistoryItem[]; prs: Map<string, number>; period: Period }) {
  const { current, previous } = distribution(history, period);
  const before = previousPeriod(period);
  const prsIn = (p: Period) => inPeriod(history, p).reduce((sum, w) => sum + (prs.get(w.id) ?? 0), 0);
  const stats = [
    { label: t('profile.workouts'), value: current.workouts, was: previous?.workouts, format: String },
    { label: t('stat.duration'), value: current.seconds, was: previous?.seconds, format: formatDuration },
    { label: t('stat.volume'), value: current.volume, was: previous?.volume, format: (v: number) => t('unit.kgValue', { v: formatWeight(v) }) },
    { label: t('stat.prs'), value: prsIn(period), was: before ? prsIn(before) : undefined, format: String },
  ];

  return (
    <div className="grid grid-cols-2 gap-2">
      {stats.map(({ label, value, was, format }) => (
        <GlassCard key={label} className="p-3">
          <div className="text-sm text-neutral-300">{label}</div>
          <div className="text-lg font-bold">{format(value)}</div>
          {was !== undefined && <Change by={value - was} format={format} />}
        </GlassCard>
      ))}
    </div>
  );
}
