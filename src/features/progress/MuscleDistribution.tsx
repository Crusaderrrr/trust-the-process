import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer } from 'recharts';
import { GlassCard, SectionTitle } from '../../components/ui';
import type { Period } from '../../domain/dates';
import { AXES, distribution } from '../../domain/distribution';
import { t } from '../../i18n';
import type { HistoryItem } from '../../repositories/workouts';

const CURRENT = 'var(--color-green-500)';
const PREVIOUS = 'var(--color-neutral-500)';

/** Sets per muscle group as a hexagon, the period over the equally long one before. */
export default function MuscleDistribution({ history, period }: { history: HistoryItem[]; period: Period }) {
  const { current, previous } = distribution(history, period);
  const data = AXES.map((axis) => ({
    label: t(axis === 'arms' ? 'dist.arms' : `muscle.${axis}`),
    current: current.axes[axis],
    previous: previous?.axes[axis] ?? 0,
  }));
  const max = Math.max(1, ...data.flatMap((d) => [d.current, d.previous]));

  return (
    <section className="flex flex-col gap-2">
      <SectionTitle>{t('dist.title')}</SectionTitle>
      <GlassCard className="p-2">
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
      </GlassCard>
    </section>
  );
}
