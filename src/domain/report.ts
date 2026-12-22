import { addMonths, monthOf, monthRange } from './dates';
import { inPeriod, totals, type DistributionWorkout, type Totals } from './distribution';
import { mostUsed, prCountByWorkout, records, tonnage, type ExerciseRecord, type ExerciseUse, type Session, type TonnageBar } from './progress';

export type ReportWorkout = DistributionWorkout & { id: string; title: string };

export type MonthlyReport<W extends ReportWorkout = ReportWorkout> = {
  month: string;
  current: Totals;
  /** null: no workouts the month before, so there is nothing to compare with. */
  previous: Totals | null;
  prs: number;
  previousPrs: number;
  weeks: TonnageBar[];
  /** The workout with the most tonnage. */
  best: W | null;
  /** One record per exercise, its latest of the month. */
  records: ExerciseRecord[];
  top: ExerciseUse[];
};

const TOP = 5;

/** The months that have a report: finished ones with at least one workout, newest first. */
export function reportMonths(dates: string[], today: string): string[] {
  const now = monthOf(today);
  return [...new Set(dates.map(monthOf))].filter((m) => m < now).sort().reverse();
}

export function monthlyReport<W extends ReportWorkout>(month: string, history: W[], sessions: Map<number, Session[]>): MonthlyReport<W> {
  const range = monthRange(month);
  const mine = inPeriod(history, range);
  const before = inPeriod(history, monthRange(addMonths(month, -1)));
  const counts = prCountByWorkout([...sessions.values()]);
  const prsOf = (workouts: W[]) => workouts.reduce((sum, w) => sum + (counts.get(w.id) ?? 0), 0);
  const seen = new Set<number>();
  return {
    month,
    current: totals(mine),
    previous: before.length ? totals(before) : null,
    prs: prsOf(mine),
    previousPrs: prsOf(before),
    weeks: tonnage(history, 'week', range),
    best: mine.reduce<W | null>((best, w) => (!best || w.volume > best.volume ? w : best), null),
    records: inPeriod(records(sessions), range).filter((r) => !seen.has(r.exerciseId) && !!seen.add(r.exerciseId)),
    top: mostUsed(sessions, range).slice(0, TOP),
  };
}
