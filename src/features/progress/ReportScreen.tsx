import { useEffect, useMemo } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { Button } from 'glisse';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, XAxis, YAxis } from 'recharts';
import Icon from '../../components/Icon';
import { useSidePage } from '../../components/useSidePage';
import { GlassCard, PageBar, SectionTitle } from '../../components/ui';
import { parseLocalDate, today } from '../../domain/dates';
import { monthlyReport, reportMonths } from '../../domain/report';
import { formatWeight } from '../../domain/sets';
import { dateLocale, t } from '../../i18n';
import { formatDate } from '../history/HistoryScreen';
import ExerciseUseRow from './ExerciseUseRow';
import MuscleDistribution from './MuscleDistribution';
import { monthTitle } from './monthTitle';
import RecordRow from './RecordRow';
import { markReportSeen } from './seenReport';
import Summary from './Summary';
import { useExerciseMap } from './useExerciseMap';
import { useTraining } from './useTraining';

const shortDate = (d: string) => parseLocalDate(d).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short' });

/** One finished month: how it went, against the month before. Built from the history each time. */
export default function ReportScreen() {
  const month = useParams().month!;
  const data = useTraining();
  const exercises = useExerciseMap();
  const { ref, className, slideOut } = useSidePage();
  const exists = data ? reportMonths(data.history.map((w) => w.date), today()).includes(month) : undefined;
  const report = useMemo(
    () => (data && exists ? monthlyReport(month, data.history, data.sessions) : null),
    [data, exists, month],
  );
  useEffect(() => {
    if (exists) markReportSeen(month);
  }, [exists, month]);

  if (exists === false) return <Navigate to="/progress/reports" replace />;

  return (
    <div ref={ref} className={`flex flex-col gap-4 ${className}`}>
      <PageBar title={monthTitle(month)} onBack={slideOut} fallback="/progress" />
      {report && exercises && (
        <>
          <Summary current={report.current} previous={report.previous} prs={report.prs} previousPrs={report.previousPrs} />

          <section className="flex flex-col gap-2">
            <SectionTitle>{t('report.weeks')}</SectionTitle>
            <GlassCard className="p-2">
              <ResponsiveContainer width="100%" height={160}>
                <BarChart data={report.weeks} margin={{ top: 8, right: 8, bottom: 0, left: -10 }}>
                  <CartesianGrid stroke="var(--color-neutral-700)" vertical={false} />
                  <XAxis dataKey="date" tickFormatter={shortDate} tick={{ fill: 'var(--color-neutral-500)', fontSize: 11 }} stroke="var(--color-neutral-700)" />
                  <YAxis tick={{ fill: 'var(--color-neutral-500)', fontSize: 11 }} stroke="var(--color-neutral-700)" />
                  <Bar dataKey="volume" radius={[4, 4, 0, 0]} fill="var(--color-green-500)" />
                </BarChart>
              </ResponsiveContainer>
            </GlassCard>
          </section>

          {report.best && (
            <section className="flex flex-col gap-2">
              <SectionTitle>{t('report.best')}</SectionTitle>
              <GlassCard interactive>
                <Link to={`/history/${report.best.id}`} className="flex items-center gap-3 px-4 py-3">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{report.best.title}</span>
                    <span className="text-sm text-neutral-400">{formatDate(report.best.date)}</span>
                  </span>
                  <span className="font-semibold tabular-nums">{t('unit.kgValue', { v: formatWeight(report.best.volume) })}</span>
                  <Icon name="chevronRight" className="h-5 w-5 text-neutral-600" />
                </Link>
              </GlassCard>
            </section>
          )}

          {report.records.length > 0 && (
            <section className="flex flex-col gap-2">
              <SectionTitle>{t('report.records')}</SectionTitle>
              <GlassCard>
                <ul className="divide-y divide-ink/[0.06] overflow-hidden">
                  {report.records.map((r) => {
                    const exercise = exercises.get(r.exerciseId);
                    return exercise && <RecordRow key={r.exerciseId} record={r} exercise={exercise} />;
                  })}
                </ul>
              </GlassCard>
            </section>
          )}

          {report.top.length > 0 && (
            <section className="flex flex-col gap-2">
              <SectionTitle>{t('stats.mostUsed')}</SectionTitle>
              <GlassCard>
                <ul className="divide-y divide-ink/[0.06] overflow-hidden">
                  {report.top.map((u) => {
                    const exercise = exercises.get(u.exerciseId);
                    return exercise && <ExerciseUseRow key={u.exerciseId} exercise={exercise} workouts={u.workouts} />;
                  })}
                </ul>
              </GlassCard>
            </section>
          )}

          <MuscleDistribution current={report.current} previous={report.previous} />

          {/* prints the screen as it is for now; the page layout follows once the dialog works on iPhone */}
          <Button size="lg" icon={<Icon name="download" className="h-5 w-5 text-green-500" />} onClick={() => window.print()}>
            {t('report.pdf')}
          </Button>
        </>
      )}
    </div>
  );
}
