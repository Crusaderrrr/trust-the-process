import { useState } from 'react';
import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer } from 'recharts';
import { btn, card, SectionTitle } from '../../components/ui';
import { today } from '../../domain/dates';
import { AXES, distribution, PERIODS, type Period } from '../../domain/distribution';
import { formatWeight } from '../../domain/sets';
import { formatDuration } from '../../domain/workout';
import { t } from '../../i18n';
import type { HistoryItem } from '../../repositories/workouts';

const CURRENT = 'var(--color-green-500)';
const PREVIOUS = 'var(--color-neutral-500)';

/** Sets per muscle group as a hexagon, this period over the one before, with the period's totals. */
export default function MuscleDistribution({ history }: { history: HistoryItem[] }) {
  const [period, setPeriod] = useState<Period>('1m');
  const { current, previous } = distribution(history, period, today());
  const data = AXES.map((axis) => ({
    label: t(axis === 'arms' ? 'dist.arms' : `muscle.${axis}`),
    current: current.axes[axis],
    previous: previous?.axes[axis] ?? 0,
  }));
  const max = Math.max(1, ...data.flatMap((d) => [d.current, d.previous]));

  const stats = [
    { label: t('profile.workouts'), key: 'workouts', format: String },
    { label: t('stat.duration'), key: 'seconds', format: formatDuration },
    { label: t('stat.volume'), key: 'volume', format: (v: number) => t('unit.kgValue', { v: formatWeight(v) }) },
    { label: t('stat.sets'), key: 'sets', format: String },
  ] as const;

  return (
    <section className="flex flex-col gap-2">
      <SectionTitle>{t('dist.title')}</SectionTitle>
      <div className="flex gap-2">
        {(Object.keys(PERIODS) as Period[]).map((p) => (
          <button key={p} className={`${btn.chip(p === period)} flex-1`} aria-pressed={p === period} onClick={() => setPeriod(p)}>
            {t(`dist.${p}`)}
          </button>
        ))}
      </div>

      <div className={`${card} p-2`}>
        <ResponsiveContainer width="100%" height={260}>
          <RadarChart data={data} startAngle={120} endAngle={-240} outerRadius="72%">
            <PolarGrid stroke="rgba(255,255,255,0.1)" />
            <PolarAngleAxis dataKey="label" tick={{ fill: 'var(--color-neutral-400)', fontSize: 12 }} />
            <PolarRadiusAxis domain={[0, max]} tickCount={6} tick={false} axisLine={false} />
            {previous && <Radar dataKey="previous" stroke={PREVIOUS} strokeWidth={2} fill={PREVIOUS} fillOpacity={0.2} />}
            <Radar dataKey="current" stroke={CURRENT} strokeWidth={2} fill={CURRENT} fillOpacity={0.25} />
          </RadarChart>
        </ResponsiveContainer>
        {previous && (
          <div className="flex justify-end gap-3 px-2 pb-1 text-xs text-neutral-400">
            {[
              [CURRENT, t('dist.current')],
              [PREVIOUS, t('dist.previous')],
            ].map(([color, label]) => (
              <span key={label} className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: color }} />
                {label}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2">
        {stats.map(({ label, key, format }) => {
          // how much more or less than the period before
          const change = previous ? current[key] - previous[key] : 0;
          return (
            <div key={key} className={`${card} p-3`}>
              <div className="text-sm text-neutral-300">{label}</div>
              <div className="text-lg font-bold">{format(current[key])}</div>
              {previous && (
                <div className="text-xs text-neutral-500">
                  {change === 0 ? '—' : `${change > 0 ? '↑' : '↓'} ${format(Math.abs(change))}`}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
