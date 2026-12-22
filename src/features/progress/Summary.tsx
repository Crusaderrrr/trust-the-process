import { GlassCard } from '../../components/ui';
import type { Totals } from '../../domain/distribution';
import { formatWeight } from '../../domain/sets';
import { formatDuration } from '../../domain/workout';
import { t } from '../../i18n';
import Change from './Change';

/** A period's totals, each against the period before (none: `previous` is null). */
export default function Summary({
  current,
  previous,
  prs,
  previousPrs,
}: {
  current: Totals;
  previous: Totals | null;
  prs: number;
  previousPrs: number;
}) {
  const stats = [
    { label: t('profile.workouts'), value: current.workouts, was: previous?.workouts, format: String },
    { label: t('stat.duration'), value: current.seconds, was: previous?.seconds, format: formatDuration },
    { label: t('stat.volume'), value: current.volume, was: previous?.volume, format: (v: number) => t('unit.kgValue', { v: formatWeight(v) }) },
    { label: t('stat.prs'), value: prs, was: previous ? previousPrs : undefined, format: String },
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
