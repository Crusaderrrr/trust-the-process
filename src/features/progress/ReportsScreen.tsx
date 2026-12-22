import Icon from '../../components/Icon';
import { useSidePage } from '../../components/useSidePage';
import { GlassCard, LinkButton, PageBar, Row, SectionTitle } from '../../components/ui';
import { today } from '../../domain/dates';
import { reportMonths } from '../../domain/report';
import { t } from '../../i18n';
import { seenReport } from './seenReport';
import { monthTitle } from './monthTitle';
import { useNavigate } from 'react-router';
import { useTraining } from './useTraining';

function ReportRow({ month, fresh }: { month: string; fresh: boolean }) {
  const navigate = useNavigate();
  return (
    <Row
      icon="trending"
      iconBg="ui-row-accent"
      title={monthTitle(month)}
      detail={fresh && <span className="font-semibold text-green-500">{t('report.new')}</span>}
      onClick={() => navigate(`/progress/reports/${month}`)}
      chevron
    />
  );
}

/** On the Progress tab: the newest report, and the way to the older ones. */
export function LatestReport({ dates }: { dates: string[] }) {
  const months = reportMonths(dates, today());
  const latest = months[0];
  if (!latest) return null;
  return (
    <section className="flex flex-col gap-2">
      <SectionTitle>{t('report.title')}</SectionTitle>
      <GlassCard>
        <div className="overflow-hidden">
          <ReportRow month={latest} fresh={latest > seenReport()} />
        </div>
      </GlassCard>
      {months.length > 1 && <LinkButton to="/progress/reports">{t('report.all')}</LinkButton>}
    </section>
  );
}

export default function ReportsScreen() {
  const data = useTraining();
  const { ref, className, slideOut } = useSidePage();
  const months = data ? reportMonths(data.history.map((w) => w.date), today()) : [];

  return (
    <div ref={ref} className={`flex flex-col gap-4 ${className}`}>
      <PageBar title={t('report.title')} onBack={slideOut} fallback="/progress" />
      {data && months.length === 0 && (
        <div className="flex flex-col items-center gap-3 py-16 text-center text-neutral-500">
          <Icon name="trending" className="h-12 w-12 text-neutral-700" />
          {t('report.empty')}
        </div>
      )}
      {months.length > 0 && (
        <GlassCard>
          <div className="divide-y divide-white/[0.06] overflow-hidden">
            {months.map((month, i) => (
              <ReportRow key={month} month={month} fresh={i === 0 && month > seenReport()} />
            ))}
          </div>
        </GlassCard>
      )}
    </div>
  );
}
