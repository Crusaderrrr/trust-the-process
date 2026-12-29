import { useState } from 'react';
import Icon from '../../components/Icon';
import { GlassCard, LinkButton, PageHeader, Row, Segmented } from '../../components/ui';
import { parseLocalDate, today, type Period } from '../../domain/dates';
import { distribution, inPeriod } from '../../domain/distribution';
import { previousPeriod, RANGES, rangePeriod, type Range } from '../../domain/progress';
import { dateLocale, t } from '../../i18n';
import { MostUsed, RecentRecords, Streak } from './Highlights';
import Hint from '../guide/Hint';
import MuscleDistribution from './MuscleDistribution';
import RangeSheet from './RangeSheet';
import { LatestReport } from './ReportsScreen';
import Summary from './Summary';
import TonnageChart from './TonnageChart';
import { useExerciseMap } from './useExerciseMap';
import { useTraining } from './useTraining';

/** A preset, or concrete dates. */
type Selection = Range | Period;
// Kept while other screens are open, so Back returns to the same dates (until the app is reloaded).
let remembered: Selection = '3M';

function periodLabel({ from, to }: Period) {
  if (!from) return t('range.allTime');
  const thisYear = from.slice(0, 4) === today().slice(0, 4) && to.slice(0, 4) === from.slice(0, 4);
  const format = (d: string) =>
    parseLocalDate(d).toLocaleDateString(dateLocale(), {
      day: 'numeric',
      month: 'short',
      year: thisYear ? undefined : 'numeric',
    });
  return from === to ? format(from) : `${format(from)} – ${format(to)}`;
}

export default function ProgressScreen() {
  const data = useTraining();
  const exercises = useExerciseMap();
  const [selection, setSelection] = useState<Selection>(remembered);
  const [picking, setPicking] = useState(false);
  const select = (s: Selection) => setSelection((remembered = s));
  const period = typeof selection === 'string' ? rangePeriod(selection, today()) : selection;
  const compared = data && distribution(data.history, period);
  const before = previousPeriod(period);
  const prsIn = (p: Period | null) =>
    p && data ? inPeriod(data.history, p).reduce((sum, w) => sum + (data.prs.get(w.id) ?? 0), 0) : 0;

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title={t('tab.progress')}
        action={
          <LinkButton to="/history" icon={<Icon name="history" className="h-5 w-5" />}>
            {t('profile.workouts')}
          </LinkButton>
        }
      />
      {data?.history.length === 0 && (
        <div className="flex flex-col items-center gap-3 py-16 text-center text-neutral-500">
          <Icon name="trending" className="h-12 w-12 text-neutral-700" />
          {t('history.empty')}
        </div>
      )}
      {data && compared && data.history.length > 0 && (
        <>
          {/* stays at the top while scrolling, to change the dates from any section */}
          <div className="sticky top-0 z-10">
            <Segmented
              size="lg"
              items={(Object.keys(RANGES) as Range[]).map((r) => ({ value: r, label: t(`range.${r}`) }))}
              value={typeof selection === 'string' ? selection : null}
              onValueChange={(r) => select(r as Range)}
            />
          </div>
          <Hint id="reports" />
          <GlassCard>
            <div className="overflow-hidden">
              <Row icon="calendar" iconBg="ui-row-accent" title={periodLabel(period)} onClick={() => setPicking(true)} chevron />
            </div>
          </GlassCard>
          <Summary {...compared} prs={prsIn(period)} previousPrs={prsIn(before)} />
          <TonnageChart workouts={data.history} period={period} />
          <Streak dates={data.history.map((w) => w.date)} />
          <LatestReport dates={data.history.map((w) => w.date)} />
          {exercises && <MostUsed sessions={data.sessions} exercises={exercises} />}
          {exercises && <RecentRecords sessions={data.sessions} exercises={exercises} />}
          <MuscleDistribution {...compared} />
        </>
      )}
      {picking && <RangeSheet initial={period} onApply={select} onClose={() => setPicking(false)} />}
    </div>
  );
}
